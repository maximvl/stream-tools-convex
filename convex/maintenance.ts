import { internalMutation } from './_generated/server'
import { v } from 'convex/values'
import { LOTO_TTL_MS } from './lotoLib'

// Replaces the hourly Timer in Program.fs:11-16 + Cache.fs:33-36
export const evictExpiredAuthKeys = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db
      .query('auth_keys')
      .filter((q) => q.lt(q.field('expires_at'), Date.now()))
      .collect()
    for (const row of expired) await ctx.db.delete(row._id)
    return { evicted: expired.length }
  },
})

// Loto tickets are temporary: drop tickets older than the TTL.
export const evictExpiredLotoTickets = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - LOTO_TTL_MS
    const oldTickets = await ctx.db
      .query('loto_tickets')
      .withIndex('by_created', (q) => q.lt('created_at', cutoff))
      .collect()
    for (const row of oldTickets) await ctx.db.delete(row._id)
    return { evictedTickets: oldTickets.length }
  },
})

// Abandoned loto games: rows with no draws, no tickets and no winner. The
// frontend now creates game rows lazily on the first owned ticket, so an
// empty row is never a live round — but older clients/rotations left them
// behind. Run manually; batched (`limit`) because a mutation has read/write
// limits, so repeated runs drain a larger backlog.
export const evictEmptyLotoGames = internalMutation({
  args: {
    olderThanMs: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const cutoff = Date.now() - (args.olderThanMs ?? 60 * 60 * 1000)
    const limit = Math.min(Math.max(1, args.limit ?? 500), 1000)
    const candidates = await ctx.db
      .query('loto_games')
      .withIndex('by_created', (q) => q.lt('created_at', cutoff))
      .collect()
    const evictedIds: string[] = []
    for (const game of candidates) {
      if (evictedIds.length >= limit) break
      if ((game.drawn_numbers?.length ?? 0) > 0) continue
      if ((game.tickets_amount ?? 0) > 0) continue
      if (game.winner_ticket_id !== undefined) continue
      // Legacy rows may have a missing/0 counter despite real ticket rows.
      const ticket = await ctx.db
        .query('loto_tickets')
        .withIndex('by_game', (q) => q.eq('game_id', game._id))
        .first()
      if (ticket) continue
      await ctx.db.delete(game._id)
      evictedIds.push(game._id)
    }
    return { scanned: candidates.length, evicted: evictedIds.length, evictedIds }
  },
})

// Loto bans expire after 7 days: drop expired rows hourly.
export const evictExpiredLotoBans = internalMutation({
  args: {},
  handler: async (ctx) => {
    const expired = await ctx.db
      .query('loto_bans')
      .withIndex('by_expiry', (q) => q.lt('expires_at', Date.now()))
      .collect()
    for (const row of expired) await ctx.db.delete(row._id)
    return { evictedBans: expired.length }
  },
})
