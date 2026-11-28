import {
  query,
  mutation,
  internalQuery,
  internalMutation,
  type MutationCtx,
} from './_generated/server'
import { v } from 'convex/values'
import { parseIdentity, cacheKeyFor, streamChannelFor } from './userIdentity'

const SESSION_LEN = 15

function makeSessionId(len: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = crypto.getRandomValues(new Uint8Array(len))
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

// Mints a bare browser session with no channel attached (e.g. for viewers
// who own no channels yet). Identity is bound later via auth flows.
export const mintSession = mutation({
  args: {},
  handler: async () => {
    return { session_id: makeSessionId(SESSION_LEN) }
  },
})

// Primary channel priority: twitch > kick > vkvideo > wtv.
const PLATFORM_PRIORITY: Record<string, number> = { twitch: 0, kick: 1, vkvideo: 2, wtv: 3 }

export function compareChannelPriority(
  a: { platform: string; user_slug: string },
  b: { platform: string; user_slug: string },
): number {
  return (
    (PLATFORM_PRIORITY[a.platform] ?? 99) - (PLATFORM_PRIORITY[b.platform] ?? 99) ||
    a.user_slug.localeCompare(b.user_slug)
  )
}

export type AuthChannel = {
  platform: 'vkvideo' | 'twitch' | 'kick' | 'wtv'
  user_slug: string
  stream_channel: string
  via_channel: string | undefined
  updated_at: number
}

export function requireSessionId(session_id: string): string {
  const value = session_id.trim()
  if (value.length === 0) throw new Error('Missing session')
  return value
}

export function canonicalStreamChannel(stream_channel: string): string {
  const { platform, user_slug } = parseIdentity(stream_channel)
  return streamChannelFor(platform, user_slug)
}

// All stream channels authenticated under one browser-wide session,
// sorted by platform priority. Sessions are lookup keys only — identity
// lives in user_auth rows.
export async function authChannelsForSession(
  ctx: MutationCtx,
  session_id: string,
): Promise<AuthChannel[]> {
  const rows = await ctx.db
    .query('user_auth')
    .withIndex('by_session', (q) => q.eq('session_id', session_id))
    .collect()
  // TEMP-MIGRATION: skip rows not yet converted to (platform, user_slug).
  return rows
    .flatMap((r) =>
      r.platform && r.user_slug
        ? [
            {
              platform: r.platform,
              user_slug: r.user_slug,
              stream_channel: streamChannelFor(r.platform, r.user_slug),
              via_channel: r.via_channel,
              updated_at: r.updated_at,
            },
          ]
        : [],
    )
    .sort(compareChannelPriority)
}

// True when the session has a direct auth row for this exact channel.
// Callers that persist channel-scoped data (Loto tickets, bans, history)
// must use this instead of trusting game ownership alone.
export async function sessionOwnsStreamChannel(
  ctx: MutationCtx,
  session_id: string,
  stream_channel: string,
): Promise<boolean> {
  const session = requireSessionId(session_id)
  const target = canonicalStreamChannel(stream_channel)
  const channels = await authChannelsForSession(ctx, session)
  return channels.some((channel) => channel.stream_channel === target)
}

// The single representative channel for a session: first by platform
// priority (twitch, kick, vkvideo, wtv).
export async function primaryChannelForSession(
  ctx: MutationCtx,
  session_id: string,
): Promise<AuthChannel | undefined> {
  const channels = await authChannelsForSession(ctx, session_id)
  return channels[0]
}

// Internal helpers used by the `confirm` action (avoids circular imports).
export const getKey = internalQuery({
  args: { stream_channel: v.string(), session_id: v.string() },
  handler: async (ctx, args) => {
    const { platform, user_slug } = parseIdentity(args.stream_channel)
    const rows = await ctx.db
      .query('auth_keys')
      .withIndex('by_cache_key', (q) =>
        q.eq('cache_key', cacheKeyFor(platform, user_slug, args.session_id)),
      )
      .collect()
    // Tolerate duplicate rows (concurrent checks can double-insert); prefer
    // the longest-lived valid key.
    const now = Date.now()
    const best = rows
      .filter((r) => r.expires_at > now)
      .sort((a, b) => b.expires_at - a.expires_at)[0]
    if (!best) return null
    return { auth_key: best.auth_key }
  },
})

// All still-valid auth keys for one browser session. Channels share a
// single code (see `api.auth.check`), but confirm accepts any of them so
// pre-unification rows and races still verify.
export const getSessionKeys = internalQuery({
  args: { session_id: v.string() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query('auth_keys')
      .withIndex('by_session', (q) => q.eq('session_id', args.session_id))
      .collect()
    const now = Date.now()
    return rows.filter((r) => r.expires_at > now).map((r) => r.auth_key)
  },
})

export const upsertSession = internalMutation({
  args: {
    stream_channel: v.string(),
    session_id: v.string(),
    via_channel: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const { platform, user_slug } = parseIdentity(args.stream_channel)
    // Same identity can hold duplicate rows (two tabs confirming at once
    // insert twice before either sees the other): keep the latest write and
    // merge the rest away, so later .unique()-style reads never throw.
    const matches = await ctx.db
      .query('user_auth')
      .withIndex('by_user', (q) => q.eq('platform', platform).eq('user_slug', user_slug))
      .collect()
    matches.sort((a, b) => b.updated_at - a.updated_at)
    const keep = matches[0]
    if (!keep) {
      await ctx.db.insert('user_auth', {
        user_slug,
        platform,
        session_id: args.session_id,
        updated_at: Date.now(),
        via_channel: args.via_channel,
      })
      return
    }
    await ctx.db.patch(keep._id, {
      session_id: args.session_id,
      updated_at: Date.now(),
      via_channel: args.via_channel,
    })
    for (const dupe of matches.slice(1)) {
      await ctx.db.delete(dupe._id)
    }
  },
})

export const sessionOwnsChannel = query({
  args: { stream_channel: v.string(), session_id: v.string() },
  handler: async (ctx, args) => {
    try {
      const { platform, user_slug } = parseIdentity(args.stream_channel)
      const saved = await ctx.db
        .query('user_auth')
        .withIndex('by_user', (q) => q.eq('platform', platform).eq('user_slug', user_slug))
        .unique()
      return saved?.session_id === args.session_id
    } catch {
      return false
    }
  },
})

// All stream channels authenticated under one browser-wide session.
// One session owns many channels: `user_auth` holds one row per channel
// sharing the session id.
export const channelsForSession = query({
  args: { session_id: v.string() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query('user_auth')
      .withIndex('by_session', (q) => q.eq('session_id', args.session_id))
      .collect()
    // TEMP-MIGRATION: skip rows not yet converted to (platform, user_slug).
    return rows
      .flatMap((r) =>
        r.platform && r.user_slug
          ? [
              {
                stream_channel: streamChannelFor(r.platform, r.user_slug),
                platform: r.platform,
                user_slug: r.user_slug,
                via_channel: r.via_channel,
                updated_at: r.updated_at,
              },
            ]
          : [],
      )
      .sort(compareChannelPriority)
  },
})
