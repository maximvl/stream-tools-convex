import { mutation, query } from './_generated/server'
import { v } from 'convex/values'
import type { Id } from './_generated/dataModel'
import { streamerOwnerId, toFrontendTicket, type FrontendTicket } from './lotoLib'
import { isBanned } from './lotoBans'
import {
  authChannelsForSession,
  canonicalStreamChannel,
  compareChannelPriority,
  requireSessionId,
  sessionOwnsStreamChannel,
} from './authLib'
import { parseIdentity } from './userIdentity'

const DEFAULT_TICKET_SIZE = 8
const DEFAULT_MAX_NUMBER = 99

type MissingTicketReason = 'no_channels' | 'source_not_in_game' | 'unowned_source'
type TicketMutationResult =
  { persisted: true; ticket: FrontendTicket } | { persisted: false; reason: MissingTicketReason }

function canonicalChannels(channels: string[]): string[] {
  return [...new Set(channels.map(canonicalStreamChannel))]
}

// ---- Pure ticket-number helpers (ported from lotoStore.svelte.ts) ----

function fullPool(maxNumber: number): string[] {
  return Array.from({ length: maxNumber }, (_, i) => (i + 1).toString().padStart(2, '0'))
}

function sampleUnique(pool: string[], n: number): string[] {
  const arr = [...pool]
  for (let i = arr.length - 1; i > 0; i--) {
    const bytes = crypto.getRandomValues(new Uint8Array(4))
    const rand = new DataView(bytes.buffer).getUint32(0, false) / 0x100000000
    const j = Math.floor(rand * (i + 1))
    const a = arr[i] as string
    const b = arr[j] as string
    arr[i] = b
    arr[j] = a
  }
  return arr.slice(0, n)
}

// ---- Public API ----

export const createGame = mutation({
  args: {
    session_id: v.string(),
    channels: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const session_id = requireSessionId(args.session_id)
    const channels = canonicalChannels(args.channels)
    if (channels.length === 0) throw new Error('A backend game needs at least one channel')

    // Backend games are only for authorized owners, but the game may include
    // channels this session does not own. Those channels stay frontend-only.
    const owned = await authChannelsForSession(ctx, session_id)
    const ownedSet = new Set(owned.map((channel) => channel.stream_channel))
    if (!channels.some((channel) => ownedSet.has(channel))) {
      throw new Error('No owned channel in this game')
    }

    const now = Date.now()
    const game_id = await ctx.db.insert('loto_games', {
      owner_session_id: session_id,
      channels,
      created_at: now,
      drawn_numbers: [],
      tickets_amount: 0,
    })
    return { game_id }
  },
})

export const gamesForSession = query({
  args: { session_id: v.string() },
  handler: async (ctx, args) => {
    const games = await ctx.db
      .query('loto_games')
      .withIndex('by_session', (q) => q.eq('owner_session_id', args.session_id))
      .collect()
    return games
      .sort((a, b) => b.created_at - a.created_at)
      .map((g) => ({
        game_id: g._id,
        channels: g.channels,
        created_at: g.created_at,
        drawn_numbers: g.drawn_numbers,
        winner_ticket_id: g.winner_ticket_id,
        tickets_amount: g.tickets_amount ?? 0,
      }))
  },
})

export const setChannels = mutation({
  args: { game_id: v.id('loto_games'), session_id: v.string(), channels: v.array(v.string()) },
  handler: async (ctx, args) => {
    const session_id = requireSessionId(args.session_id)
    const game = await ctx.db.get(args.game_id)
    if (!game) throw new Error('Game not found')
    if (game.owner_session_id !== session_id) throw new Error('Not the game owner')
    const channels = canonicalChannels(args.channels)
    await ctx.db.patch(args.game_id, { channels })
    return { game_id: args.game_id, channels }
  },
})

export const list = query({
  args: { game_id: v.id('loto_games') },
  handler: async (ctx, args): Promise<{ tickets: FrontendTicket[] }> => {
    const tickets = await ctx.db
      .query('loto_tickets')
      .withIndex('by_game', (q) => q.eq('game_id', args.game_id))
      .collect()
    return {
      tickets: tickets.sort((a, b) => b.created_at - a.created_at).map((t) => toFrontendTicket(t)),
    }
  },
})

export const removeTicket = mutation({
  args: { ticket_id: v.id('loto_tickets'), session_id: v.string() },
  handler: async (ctx, args) => {
    const session_id = requireSessionId(args.session_id)
    const ticket = await ctx.db.get(args.ticket_id)
    if (!ticket) throw new Error('Ticket not found')
    const game = await ctx.db.get(ticket.game_id)
    if (!game || game.owner_session_id !== session_id) throw new Error('Not the game owner')
    const source = canonicalStreamChannel(`${ticket.source_server}/${ticket.source_channel}`)
    if (!(await sessionOwnsStreamChannel(ctx, session_id, source))) {
      throw new Error('Not the owner of the ticket source channel')
    }
    await ctx.db.delete(args.ticket_id)
    return { deleted: args.ticket_id }
  },
})

// Generates a ticket for the streamer's main channel (platform priority:
// twitch > kick > vkvideo > wtv, same as auth). Upserts on the synthetic
// streamer id, so pressing again re-rolls instead of duplicating. Rejected
// once a winner is set — same rule as rolls.
export const addStreamerTicket = mutation({
  args: {
    game_id: v.id('loto_games'),
    session_id: v.string(),
    ticket_size: v.optional(v.number()),
    max_number: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<TicketMutationResult> => {
    const session_id = requireSessionId(args.session_id)
    const game = await ctx.db.get(args.game_id)
    if (!game) throw new Error('Game not found')
    if (game.owner_session_id !== session_id) throw new Error('Not the game owner')
    if (game.winner_ticket_id !== undefined) throw new Error('Game already has a winner')
    if (game.channels.length === 0) return { persisted: false, reason: 'no_channels' }

    const parsed = game.channels.flatMap((c) => {
      try {
        const identity = parseIdentity(c)
        return [{ ...identity, stream_channel: c }]
      } catch {
        return []
      }
    })
    if (parsed.length === 0) throw new Error('Game has no valid channels')
    parsed.sort(compareChannelPriority)
    const main = parsed[0] as { platform: string; user_slug: string }
    const channel = main.user_slug.toLowerCase()
    const source = canonicalStreamChannel(`${main.platform}/${channel}`)
    if (!(await sessionOwnsStreamChannel(ctx, session_id, source))) {
      return { persisted: false, reason: 'unowned_source' }
    }

    const ticketSize = args.ticket_size ?? DEFAULT_TICKET_SIZE
    const maxNumber = args.max_number ?? DEFAULT_MAX_NUMBER
    const ticket = {
      owner_id: streamerOwnerId(main.platform, channel),
      owner_name: channel,
      value: sampleUnique(fullPool(maxNumber), ticketSize),
      type: 'chat' as const,
      source_server: main.platform,
      source_channel: channel,
      created_at: Date.now(),
    }
    if (await isBanned(ctx, ticket.source_server, ticket.source_channel, ticket.owner_name)) {
      throw new Error('User is banned')
    }
    // Upsert only within the streamer's chat type so a bonus points ticket
    // (if any) for the same owner is not replaced.
    const existingCandidates = await ctx.db
      .query('loto_tickets')
      .withIndex('by_game_owner', (q) =>
        q.eq('game_id', args.game_id).eq('owner_id', ticket.owner_id),
      )
      .collect()
    const existing = existingCandidates.find((r) => r.type === ticket.type)
    let id: Id<'loto_tickets'>
    if (existing) {
      // Re-registration replaces the numbers but keeps the original
      // creation time (first registration holds the place in line).
      await ctx.db.patch(existing._id, {
        owner_name: ticket.owner_name,
        value: ticket.value,
        type: ticket.type,
        source_server: ticket.source_server,
        source_channel: ticket.source_channel,
      })
      id = existing._id
    } else {
      id = await ctx.db.insert('loto_tickets', {
        game_id: args.game_id,
        ...ticket,
        color: 'random',
        variant: 1,
        isLatecomer: false,
      })
      // New owner — count it. Re-rolls patch in place and don't double-count.
      await ctx.db.patch(args.game_id, { tickets_amount: (game.tickets_amount ?? 0) + 1 })
    }
    const row = await ctx.db.get(id)
    if (!row) throw new Error('Ticket not found')
    return { persisted: true, ticket: toFrontendTicket(row) }
  },
})

// Frontend-created ticket (one ticket per owner: resending from the same
// owner replaces the previous ticket — "last message wins"). Tickets are
// generated in the frontend from its chat polling and persisted here.
export const addTicket = mutation({
  args: {
    game_id: v.id('loto_games'),
    session_id: v.string(),
    owner_id: v.string(),
    owner_name: v.string(),
    value: v.array(v.string()),
    type: v.union(v.literal('chat'), v.literal('points')),
    source_server: v.string(),
    source_channel: v.string(),
    created_at: v.number(),
  },
  handler: async (ctx, args): Promise<TicketMutationResult> => {
    const session_id = requireSessionId(args.session_id)
    const game = await ctx.db.get(args.game_id)
    if (!game) throw new Error('Game not found')
    if (game.owner_session_id !== session_id) throw new Error('Not the game owner')
    if (game.winner_ticket_id !== undefined) throw new Error('Game already has a winner')
    if (game.channels.length === 0) return { persisted: false, reason: 'no_channels' }

    const source = canonicalStreamChannel(`${args.source_server}/${args.source_channel}`)
    const gameChannels = new Set(game.channels.map(canonicalStreamChannel))
    if (!gameChannels.has(source)) {
      return { persisted: false, reason: 'source_not_in_game' }
    }
    if (!(await sessionOwnsStreamChannel(ctx, session_id, source))) {
      return { persisted: false, reason: 'unowned_source' }
    }

    if (args.owner_id.length === 0) throw new Error('Invalid owner_id')
    if (args.owner_name.length === 0) throw new Error('Invalid owner_name')
    if (args.value.length === 0 || args.value.length > 99) throw new Error('Invalid value')
    for (const n of args.value) {
      if (!/^\d{2}$/.test(n)) throw new Error('Invalid number')
    }
    if (await isBanned(ctx, args.source_server, args.source_channel, args.owner_name)) {
      throw new Error('User is banned')
    }
    const draft = {
      owner_id: args.owner_id,
      owner_name: args.owner_name,
      value: args.value,
      type: args.type,
      source_server: args.source_server,
      source_channel: args.source_channel,
      created_at: args.created_at,
    }
    // A user may hold several tickets of different types (e.g. a regular
    // chat ticket plus a bonus points ticket). Upsert only within the same
    // type so a points ticket never replaces a regular ticket for the same
    // user (and vice versa).
    const existingCandidates = await ctx.db
      .query('loto_tickets')
      .withIndex('by_game_owner', (q) =>
        q.eq('game_id', args.game_id).eq('owner_id', args.owner_id),
      )
      .collect()
    const existing = existingCandidates.find((r) => r.type === args.type)
    let id: Id<'loto_tickets'>
    if (existing) {
      // Re-registration replaces the numbers but keeps the original
      // creation time (first registration holds the place in line).
      await ctx.db.patch(existing._id, {
        owner_name: draft.owner_name,
        value: draft.value,
        type: draft.type,
        source_server: draft.source_server,
        source_channel: draft.source_channel,
      })
      id = existing._id
    } else {
      id = await ctx.db.insert('loto_tickets', {
        game_id: args.game_id,
        ...draft,
        color: 'random',
        variant: 1,
        isLatecomer: false,
      })
      // New ticket of this type — count it. Re-registrations of the same
      // type patch in place and don't double-count. A bonus points ticket
      // added alongside a regular chat ticket is a separate ticket and is
      // counted separately.
      await ctx.db.patch(args.game_id, { tickets_amount: (game.tickets_amount ?? 0) + 1 })
    }
    const row = await ctx.db.get(id)
    if (!row) throw new Error('Ticket not found')
    return { persisted: true, ticket: toFrontendTicket(row) }
  },
})

export const getGame = query({
  args: { game_id: v.id('loto_games') },
  handler: async (ctx, args) => {
    const game = await ctx.db.get(args.game_id)
    if (!game) return null
    return {
      game_id: game._id,
      channels: game.channels,
      drawn_numbers: game.drawn_numbers,
      winner_ticket_id: game.winner_ticket_id,
      finished_at: game.finished_at,
      created_at: game.created_at,
      tickets_amount: game.tickets_amount ?? 0,
    }
  },
})

// Browser picks the rolled number (keeps the roll animation in sync);
// backend stores it as source of truth. Rolls for a game that already has
// a winner are ignored.
export const pushDrawnNumber = mutation({
  args: { game_id: v.id('loto_games'), session_id: v.string(), number: v.string() },
  handler: async (ctx, args) => {
    const session_id = requireSessionId(args.session_id)
    const game = await ctx.db.get(args.game_id)
    if (!game) throw new Error('Game not found')
    if (game.owner_session_id !== session_id) throw new Error('Not the game owner')
    if (game.channels.length === 0) {
      return {
        ignored: true as const,
        reason: 'no_channels' as const,
        drawn_numbers: game.drawn_numbers,
      }
    }
    if (game.winner_ticket_id !== undefined)
      return { ignored: true as const, drawn_numbers: game.drawn_numbers }
    if (!/^\d{2}$/.test(args.number)) throw new Error('Invalid number')
    if (!game.drawn_numbers.includes(args.number)) {
      await ctx.db.patch(args.game_id, { drawn_numbers: [...game.drawn_numbers, args.number] })
    }
    const updated = await ctx.db.get(args.game_id)
    return { ignored: false as const, drawn_numbers: updated?.drawn_numbers ?? game.drawn_numbers }
  },
})

// Frontend winner watcher reports the derived winner (or null to clear,
// e.g. after the winning ticket is deleted). Setting a winner stamps
// finished_at (kept on re-reports); clearing removes only the winner id —
// finished_at is kept so the game still auto-rotates after its finish.
export const setWinner = mutation({
  args: {
    game_id: v.id('loto_games'),
    session_id: v.string(),
    ticket_id: v.optional(v.id('loto_tickets')),
  },
  handler: async (ctx, args) => {
    const session_id = requireSessionId(args.session_id)
    const game = await ctx.db.get(args.game_id)
    if (!game) throw new Error('Game not found')
    if (game.owner_session_id !== session_id) throw new Error('Not the game owner')
    if (game.channels.length === 0) {
      return {
        ignored: true as const,
        reason: 'no_channels' as const,
        winner_ticket_id: game.winner_ticket_id,
        finished_at: game.finished_at,
      }
    }
    if (args.ticket_id !== undefined) {
      const ticket = await ctx.db.get(args.ticket_id)
      if (!ticket || ticket.game_id !== args.game_id) throw new Error('Ticket not found in game')
      const source = canonicalStreamChannel(`${ticket.source_server}/${ticket.source_channel}`)
      if (!(await sessionOwnsStreamChannel(ctx, session_id, source))) {
        throw new Error('Not the owner of the winning ticket source channel')
      }
      const finished_at = game.finished_at ?? Date.now()
      await ctx.db.patch(args.game_id, { winner_ticket_id: args.ticket_id, finished_at })
      return { winner_ticket_id: args.ticket_id, finished_at }
    }
    await ctx.db.patch(args.game_id, { winner_ticket_id: undefined })
    return { winner_ticket_id: args.ticket_id, finished_at: game.finished_at }
  },
})

// Records the finish time for games whose winner row is a local temp id
// (setWinner needs a real ticket id, so the watcher can't report those).
// Keeps the first timestamp — re-marks are no-ops.
export const markFinished = mutation({
  args: { game_id: v.id('loto_games'), session_id: v.string() },
  handler: async (ctx, args) => {
    const session_id = requireSessionId(args.session_id)
    const game = await ctx.db.get(args.game_id)
    if (!game) throw new Error('Game not found')
    if (game.owner_session_id !== session_id) throw new Error('Not the game owner')
    if (game.channels.length === 0) {
      return {
        ignored: true as const,
        reason: 'no_channels' as const,
        finished_at: game.finished_at,
      }
    }
    const finished_at = game.finished_at ?? Date.now()
    if (game.finished_at === undefined) {
      await ctx.db.patch(args.game_id, { finished_at })
    }
    return { finished_at }
  },
})
