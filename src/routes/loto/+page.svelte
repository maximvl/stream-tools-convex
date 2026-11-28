<script lang="ts">
  import ConnectionDialog from '$lib/components/connections/ConnectionDialog.svelte'
  import LotoSettingsDialog from '$lib/components/loto/LotoSettingsDialog.svelte'
  import { getChatStore } from '$lib/context'
  import { getLotoConfigStore, LotoStore, setLotoStore } from '$lib/stores/lotoStore.svelte'
  import { TimerStore } from '$lib/stores/timerStore.svelte'

  import { untrack } from 'svelte'

  import LotoTicket from '$lib/components/loto/LotoTicket.svelte'
  import LotoLogo from '$lib/components/loto/LotoLogo.svelte'
  import LotoWinnerBanner from '$lib/components/loto/LotoWinnerBanner.svelte'
  import PlatformTicketCounts from '$lib/components/loto/PlatformTicketCounts.svelte'
  import SlotDigit from '$lib/components/loto/SlotDigit.svelte'
  import { Button } from '$lib/components/ui/button'
  import { flip } from 'svelte/animate'
  import { fade } from 'svelte/transition'
  import Nav from '$lib/components/layout/Nav.svelte'
  import SuperGame from '$lib/components/loto/supergame/SuperGame.svelte'
  import LotoWinners from '$lib/components/loto/LotoWinners.svelte'
  import { createQueries } from '@tanstack/svelte-query'
  import { useConvexClient } from 'convex-svelte'
  import type { Id } from '../../../convex/_generated/dataModel.js'
  import { getSessionId, SESSION_CHANGE_EVENT } from '$lib/session'
  import type { ConnKey } from '$lib/stores/chatMessagesStore.svelte'
  import type { LotoTicket as LotoTicketData } from '$lib/components/loto/types'
  import { LocalStore } from '$lib/stores/localStore.svelte'
  import {
    addLotoTicket,
    createLotoGame,
    setLotoChannels,
    removeLotoTicket,
    pushDrawnNumber,
    setLotoWinner,
    addStreamerTicket,
    banLotoUser,
    markGameFinished,
  } from '$lib/api/lotoTickets'
  import { fetchVkRoles } from '$lib/api'
  import type { ChatServer } from '$lib/types'
  import {
    BackgroundImages,
    FINISHED_GAME_ROTATE_AFTER_MS,
    LOTO_CREATE_GAME_TIMEOUT_MS,
    LOTO_GAME_STALE_AFTER_MS,
  } from '$lib/constants'

  import BgPattern5 from '$lib/components/common/BgPattern5.svelte'
  import LotoTicketsSync from '$lib/components/loto/LotoTicketsSync.svelte'
  import LotoGameSync from '$lib/components/loto/LotoGameSync.svelte'
  import LotoBansSync from '$lib/components/loto/LotoBansSync.svelte'
  import { NumberToFancyName } from '$lib/components/loto/utils'
  import TicketPanel from '$lib/components/loto/TicketPanel.svelte'
  import { AuthStore } from '$lib/stores/authStore.svelte'
  import AuthDialog from '$lib/components/auth/AuthDialog.svelte'
  import { applyLotoTheme, lotoTheme } from '$lib/stores/lotoTheme.svelte'
  import LotoThemeSwitcher from '$lib/components/loto/LotoThemeSwitcher.svelte'
  import '$lib/components/loto/loto-theme.css'

  const lotoConfig = getLotoConfigStore()
  const lotoStore = new LotoStore(lotoConfig)
  setLotoStore(lotoStore)
  const store = getChatStore()
  const countdownTimer = new TimerStore()
  let addingStreamer = $state(false)

  const authStore = new AuthStore()
  lotoStore.setAuthStore(authStore)

  // Theme tokens are applied to <html> (namespaced --loto-*) so portaled
  // dialogs and fixed layers see them too. Cleanup runs on switch/unmount.
  // The immediate call avoids a one-frame flash before the first effect.
  applyLotoTheme(lotoTheme.theme)
  $effect(() => {
    return applyLotoTheme(lotoTheme.theme)
  })

  // ---- Backend loto game (instance id) ----
  // gameId null means pure frontend mode: no backend records are created or
  // stored, tickets/draws/winners all stay local. The savers below no-op
  // until a backend game is attached (see backendEnabled below).
  const convex = useConvexClient()
  const gameIdStore = new LocalStore<string | null>('loto-game-id', null)

  // Resume a stored backend game only when a session exists; otherwise stay
  // fully local (gameId null) until auth arrives.
  if (gameIdStore.value && getSessionId()) {
    lotoStore.setGameId(gameIdStore.value)
  }
  lotoStore.ticketRemover = (ticketId, ticket) => {
    if (!backendEnabled || !isOwnerFor(ticket)) return
    removeLotoTicket(convex, ticketId as Id<'loto_tickets'>).catch((e) => console.error(e))
  }
  lotoStore.banSaver = (ticketId, ticket) => {
    if (!backendEnabled || !isOwnerFor(ticket)) return
    banLotoUser(convex, ticketId as Id<'loto_tickets'>).catch((e) => console.error(e))
  }
  lotoStore.ticketSaver = (draft) => {
    const gameId = lotoStore.gameId
    if (!gameId || !backendEnabled) return
    if (!isChannelOwned(draft.source_server, draft.source_channel)) return
    addLotoTicket(convex, gameId as Id<'loto_games'>, draft)
      .then((result) => {
        // Ignore a response that belongs to a game replaced while in flight.
        if (result.persisted && lotoStore.gameId === gameId) {
          lotoStore.upsertConfirmedTicket(result.ticket as unknown as LotoTicketData)
        }
      })
      .catch((e) => console.error(e))
  }
  lotoStore.drawPusher = (number: string) => {
    if (!lotoStore.gameId || !backendEnabled) return
    pushDrawnNumber(convex, lotoStore.gameId as Id<'loto_games'>, number).catch((e) =>
      console.error(e),
    )
  }
  lotoStore.winnerReporter = (ticketId: string | null) => {
    if (!lotoStore.gameId || !backendEnabled) return
    setLotoWinner(
      convex,
      lotoStore.gameId as Id<'loto_games'>,
      ticketId as Id<'loto_tickets'> | null,
    ).catch((e) => console.error(e))
  }

  // Stream channels for the game, from connected chats (lowercased match backend).
  const gameChannels = $derived(store.connectedConnections.map((c) => c.toLowerCase() as ConnKey))

  // True when this browser session proved ownership of the channel. Matches
  // the backend helper; unowned channels remain usable in frontend-only mode.
  function isChannelOwned(server: string, channel: string): boolean {
    const want = `${server}/${channel}`.toLowerCase()
    const key = store.connectedConnections.find((c) => c.toLowerCase() === want)
    return key ? (authStore.connectionInfo[key]?.authenticated ?? false) : false
  }

  // Streamer-ticket generation is available when there is any channel to
  // generate it for. The backend decides whether that channel is persistable.
  const canGenerateStreamerTicket = $derived(gameChannels.length > 0)

  // Reactive session id: AuthChannel mints it asynchronously after mount,
  // so a plain getSessionId() read would miss it.
  let sessionId = $state<string | undefined>(undefined)
  $effect(() => {
    sessionId = getSessionId()
    const onSession = (e: Event) => {
      sessionId = (e as CustomEvent<string>).detail ?? getSessionId()
    }
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === 'convex-app:session') sessionId = getSessionId()
    }
    window.addEventListener(SESSION_CHANGE_EVENT, onSession)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(SESSION_CHANGE_EVENT, onSession)
      window.removeEventListener('storage', onStorage)
    }
  })

  // Backend mode needs an *authed* session: a session id plus proof of
  // ownership of at least one connected channel. Without that the game runs
  // purely in the frontend — no backend records, tickets, draws or winners
  // are created or stored.
  const backendEnabled = $derived(
    !!sessionId &&
      gameChannels.length > 0 &&
      gameChannels.some((c) => {
        const [server, channel] = c.split('/')
        return !!server && !!channel && isChannelOwned(server, channel)
      }),
  )

  // Size params for the generated streamer ticket (chat tickets carry their
  // own values from the frontend ticket factory).
  const pollParams = () => ({
    ticket_size: lotoConfig.value.ticket_size,
    max_number: lotoConfig.value.max_number,
  })

  // In-flight guard for background game creation (initial attach and
  // auto-rotation). Manual "new game" presses deliberately do NOT wait on it:
  // they reset the board locally first and supersede any older create via
  // createGeneration, so a slow create can never swallow the click.
  let ensuringGame = false
  let ensuringGamePromise: Promise<void> | null = null

  // Bumped on every new-game request (manual or automatic). A create that
  // resolves after a newer request must not publish its game id, otherwise
  // the board would jump back to the older game.
  let createGeneration = 0

  // Manual press feedback: a busy label plus a visible error instead of a
  // click that silently does nothing when the backend call fails.
  let newGamePending = $state(false)
  let newGameError = $state<string | null>(null)
  let newGameErrorTimer: ReturnType<typeof setTimeout> | null = null

  function showNewGameError(message: string) {
    newGameError = message
    if (newGameErrorTimer) clearTimeout(newGameErrorTimer)
    newGameErrorTimer = setTimeout(() => {
      newGameErrorTimer = null
      newGameError = null
    }, 8000)
  }

  function clearNewGameError() {
    if (newGameErrorTimer) clearTimeout(newGameErrorTimer)
    newGameErrorTimer = null
    newGameError = null
  }

  $effect(() => {
    return () => {
      if (newGameErrorTimer) clearTimeout(newGameErrorTimer)
    }
  })

  // One rotation attempt per game id: a failed create must not retry-loop.
  let rotationAttemptedFor: string | null = null

  // Channels already synced to the backend game — avoids re-sending on
  // every auth flicker (setChannels is idempotent, this just saves noise).
  // Null means "not synced yet", which matters for a legitimate empty list.
  let lastSyncedChannels: string | null = null

  function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms)
      promise.then(
        (value) => {
          clearTimeout(timer)
          resolve(value)
        },
        (error) => {
          clearTimeout(timer)
          reject(error)
        },
      )
    })
  }

  function trackGameCreate(work: () => Promise<void>): Promise<void> {
    ensuringGame = true
    const promise = Promise.resolve()
      .then(work)
      .catch((e) => {
        console.error(e)
      })
      .finally(() => {
        ensuringGame = false
        if (ensuringGamePromise === promise) ensuringGamePromise = null
      })
    ensuringGamePromise = promise
    return promise
  }

  // Pushes locally-collected progress (pure frontend mode) into a freshly
  // created backend game when auth arrives mid-game. Draws go sequentially
  // (order matters); tickets are independent upserts. Runs *before* the new
  // gameId is published, so the subscriptions mount onto converged state.
  async function flushLocalProgress(gameId: Id<'loto_games'>) {
    const draws = [...lotoStore.drawnNumbers]
    // Only owned-source tickets are persistable. Unowned tickets remain
    // local-only for the lifetime of this round.
    const tickets = lotoStore.remoteTickets.filter((t) =>
      isChannelOwned(t.source.server, t.source.channel),
    )
    for (const n of draws) {
      try {
        await pushDrawnNumber(convex, gameId, n)
      } catch (e) {
        console.error(e)
      }
    }
    await Promise.allSettled(
      tickets.map((t) =>
        addLotoTicket(convex, gameId, {
          owner_id: t.owner_id,
          owner_name: t.owner_name,
          value: t.value,
          type: t.type,
          source_server: t.source.server,
          source_channel: t.source.channel,
          created_at: t.created_at,
        }),
      ),
    )
  }

  // Publish a freshly created game. Skip the blocking "Загрузка игры…" gate:
  // a page-created game is known to start empty (no draws), so the reset
  // board can stay interactive while the subscriptions converge behind it.
  function publishGame(gameId: string, channels: string[]) {
    gameIdStore.value = gameId
    lotoStore.setGameId(gameId)
    lastSyncedChannels = channels.join(',')
    lotoStore.markTicketsLoaded()
    lotoStore.markGameLoaded()
  }

  // Instant reset for a manual press: detach the current game FIRST so its
  // still-mounted live query cannot echo old draws/tickets over the fresh
  // board, then clear the local round state.
  function resetLocalRound() {
    gameIdStore.value = null
    lotoStore.setGameId(null)
    lotoStore.newGame()
    lastSyncedChannels = null
    rotationAttemptedFor = null
  }

  async function ensureGame(): Promise<void> {
    if (!sessionId) return
    if (newGamePending) return
    if (ensuringGamePromise) return ensuringGamePromise
    if (lotoStore.gameId) {
      // A backend game can exist with zero channels (idle). Channel changes
      // are allowed regardless of ownership; the server authorizes the game
      // owner and per-source writes separately.
      const key = gameChannels.join(',')
      if (key === lastSyncedChannels) return
      try {
        await setLotoChannels(convex, lotoStore.gameId as Id<'loto_games'>, [...gameChannels])
        lastSyncedChannels = key
      } catch (e) {
        console.error(e)
      }
      return
    }

    // No backend game yet: only create one when this session owns at least
    // one of the connected channels. Otherwise Loto stays frontend-only.
    if (!backendEnabled) return

    const generation = createGeneration
    const channels = [...gameChannels]
    return trackGameCreate(async () => {
      // Re-check: a manual press may have started while this was queued.
      if (lotoStore.gameId || newGamePending) return
      // Snapshot local progress first: attaching a backend game must not
      // drop tickets/draws collected while running purely in frontend.
      const hadLocalProgress =
        lotoStore.remoteTickets.length > 0 || lotoStore.drawnNumbers.length > 0
      const res = await withTimeout(createLotoGame(convex, channels), LOTO_CREATE_GAME_TIMEOUT_MS)
      // A manual press (or another rotation) superseded this create: its row
      // is an orphan, but publishing it would flash the older game back.
      if (generation !== createGeneration || newGamePending) return
      if (hadLocalProgress) {
        await flushLocalProgress(res.game_id)
        if (generation !== createGeneration || newGamePending) return
      }
      if (lotoStore.gameId) return
      publishGame(res.game_id as string, channels)
    })
  }

  $effect(() => {
    // Track everything that can flip backend availability: session minting
    // is async, and auth arrives per-channel after the chat proof.
    void sessionId
    void lotoStore.gameId
    void gameChannels.length
    void backendEnabled
    untrack(() => {
      void ensureGame()
    })
  })

  // Drops a zombie binding: the stored game id points at a row that no
  // longer exists (subscription settled null — e.g. the backend was reset).
  // Without this the page would keep syncing against a ghost game forever.
  // Runs before the rotation effects so a ghost never triggers a rotation.
  $effect(() => {
    if (!lotoStore.gameMissing || !lotoStore.gameId) return
    untrack(() => {
      console.warn('[loto] stored game is gone — clearing binding')
      gameIdStore.value = null
      lotoStore.setGameId(null)
      lastSyncedChannels = null
    })
  })

  // Auto-rotate stale games: older than LOTO_GAME_STALE_AFTER_MS *and*
  // empty (nothing on the board — e.g. tickets aged out via the 24h
  // eviction). A game that still has tickets is live and never auto-rotates
  // no matter its age. Unknown age (game payload not arrived yet) never
  // matches either, so a fresh game's own first payload can't trigger a
  // spurious rotation. Missing channels never block it: the new game starts
  // channel-less and ensureGame syncs channels in when they connect.
  // Reuses rotateToNewGame for the reset + LocalStore write.
  $effect(() => {
    if (gameChannels.length === 0) return
    if (!lotoStore.gameLoaded || !lotoStore.ticketsLoaded) return
    const createdAt = lotoStore.gameCreatedAt
    if (createdAt === null || Date.now() - createdAt <= LOTO_GAME_STALE_AFTER_MS) return
    // Only an old AND empty game is stale — keep live games with tickets.
    if (lotoStore.remoteTickets.length > 0) return
    const gameId = lotoStore.gameId
    if (!gameId || rotationAttemptedFor === gameId) return
    // Rotation only applies to backend games with an authed session. Pure
    // frontend games have no created_at to go stale by, and a failed create
    // must not consume the single attempt (retry when auth arrives).
    if (!backendEnabled) return
    // A concurrent ensureGame create will either mint a fresh game (mooting
    // this) or settle without changes — either way retry on the next change,
    // so don't consume the single attempt here.
    if (ensuringGame || newGamePending) return
    rotationAttemptedFor = gameId
    untrack(() => {
      void rotateToNewGame({ preservePending: true })
    })
  })

  // Persist the finish time whenever a winner is derived — even for local
  // temp-id rows that setWinner can't accept (it needs a real ticket id).
  // The finished-game rotation on next load keys off finished_at, so live
  // finishes must stamp it too. Keeps the first timestamp server-side.
  $effect(() => {
    const winner = lotoStore.winner
    untrack(() => {
      if (!winner || !lotoStore.gameId || !backendEnabled) return
      if (!isOwnerFor(winner)) return
      markGameFinished(convex, lotoStore.gameId as Id<'loto_games'>).catch((e) => console.error(e))
    })
  })

  // Finished-game rotation: a loaded game that already has a winner and
  // finished over FINISHED_GAME_ROTATE_AFTER_MS ago is not restored —
  // start a fresh game instead. Games finished before finished_at existed
  // carry a winner but no timestamp and rotate as well. Shares the single
  // rotation attempt per game id with the stale-game rotation above.
  $effect(() => {
    if (gameChannels.length === 0) return
    if (!lotoStore.gameLoaded || !backendEnabled) return
    const gameId = lotoStore.gameId
    if (!gameId || rotationAttemptedFor === gameId) return
    if (ensuringGame || newGamePending) return
    const finishedAt = lotoStore.gameFinishedAt
    const finishedLongAgo =
      (finishedAt !== null && Date.now() - finishedAt > FINISHED_GAME_ROTATE_AFTER_MS) ||
      (finishedAt === null && lotoStore.backendWinnerTicketId !== null)
    if (!finishedLongAgo) return
    rotationAttemptedFor = gameId
    untrack(() => {
      void rotateToNewGame({ preservePending: true })
    })
  })

  // Dead-game drop without backend: same deadness rules as the two rotations
  // above (stale-old-and-empty, or finished long ago), but with no authed
  // session there is nothing to rotate *to* — drop the binding and reset
  // locally instead, so a restored dead game doesn't sit on the board with
  // yesterday's rolls forever (e.g. tickets aged out, auth never arrives).
  // Never wipes unsaved offline registrations: with pending tickets around,
  // the binding is kept until backend arrives and ensureGame attaches them
  // to a fresh game via flush. Shares the single rotation attempt per game.
  $effect(() => {
    if (!lotoStore.gameLoaded || !lotoStore.ticketsLoaded) return
    // With a session and no channels, the backend game is intentionally
    // idle. Keep it until a channel is added again.
    if (sessionId && gameChannels.length === 0) return
    if (backendEnabled) return
    if (ensuringGame || newGamePending) return
    const gameId = lotoStore.gameId
    if (!gameId || rotationAttemptedFor === gameId) return
    if (lotoStore.pendingTicketDrafts().length > 0) return
    const createdAt = lotoStore.gameCreatedAt
    const stale =
      createdAt !== null &&
      Date.now() - createdAt > LOTO_GAME_STALE_AFTER_MS &&
      lotoStore.remoteTickets.length === 0
    const finishedAt = lotoStore.gameFinishedAt
    const finishedLongAgo =
      (finishedAt !== null && Date.now() - finishedAt > FINISHED_GAME_ROTATE_AFTER_MS) ||
      (finishedAt === null && lotoStore.backendWinnerTicketId !== null)
    if (!stale && !finishedLongAgo) return
    rotationAttemptedFor = gameId
    untrack(() => {
      gameIdStore.value = null
      lotoStore.setGameId(null)
      lotoStore.newGame()
      lastSyncedChannels = null
    })
  })

  // Auto-rotation for a dead restored game: create the replacement first, so
  // a failed create keeps the current board untouched. Manual presses use
  // startNewGame below instead, which resets immediately.
  //
  // preservePending keeps registrations collected while offline (optimistic
  // tickets never confirmed by the backend) by flushing them into the fresh
  // game. Draws are intentionally not carried over — a rotated game starts
  // fresh rolls.
  async function rotateToNewGame(opts?: { preservePending?: boolean }) {
    if (ensuringGame || newGamePending) return
    const generation = ++createGeneration
    const channels = [...gameChannels]
    await trackGameCreate(async () => {
      try {
        const res = await withTimeout(createLotoGame(convex, channels), LOTO_CREATE_GAME_TIMEOUT_MS)
        if (generation !== createGeneration || newGamePending) return
        if (opts?.preservePending) {
          // Unowned-source tickets stay local-only; only owned channels can
          // be persisted into the fresh backend game.
          const drafts = lotoStore
            .pendingTicketDrafts()
            .filter((d) => isChannelOwned(d.source_server, d.source_channel))
          await Promise.allSettled(drafts.map((d) => addLotoTicket(convex, res.game_id, d)))
          if (generation !== createGeneration || newGamePending) return
        }
        publishGame(res.game_id as string, channels)
        lotoStore.newGame()
      } catch (e) {
        console.error(e)
        // A failed create must not consume the single rotation attempt:
        // publish never happened (binding unchanged), so re-arm and let the
        // next reactive change retry instead of sticking on a dead game.
        rotationAttemptedFor = null
      }
    })
  }

  // Manual "Новая игра": reset the board synchronously, then attach a fresh
  // backend game in the background. The press must always do something, even
  // when the backend is slow, reconnecting or unreachable. A manual press is
  // a clean slate, so locally collected tickets/draws are dropped — only
  // tickets registered *while the create is in flight* are persisted.
  async function startNewGame() {
    if (newGamePending) return
    // A backend game with no channels is intentionally idle. Wait for a
    // channel to return instead of dropping the binding/resetting locally.
    if (sessionId && lotoStore.gameId && gameChannels.length === 0) return
    const generation = ++createGeneration
    newGamePending = true
    clearNewGameError()
    const channels = [...gameChannels]
    resetLocalRound()
    if (!backendEnabled) {
      newGamePending = false
      return
    }
    try {
      const res = await withTimeout(createLotoGame(convex, channels), LOTO_CREATE_GAME_TIMEOUT_MS)
      if (generation !== createGeneration) return
      // Tickets collected while the create was in flight had no backend game
      // attached yet (ticketSaver no-ops without a gameId). Persist only the
      // tickets whose source channel this session owns — unowned channels
      // stay local-only, same as during normal play.
      const drafts = lotoStore
        .pendingTicketDrafts()
        .filter((d) => isChannelOwned(d.source_server, d.source_channel))
      publishGame(res.game_id as string, channels)
      if (drafts.length > 0) {
        void Promise.allSettled(drafts.map((d) => addLotoTicket(convex, res.game_id, d)))
      }
    } catch (e) {
      console.error(e)
      if (generation === createGeneration) {
        showNewGameError('Не удалось создать игру на сервере — играем локально')
      }
    } finally {
      newGamePending = false
    }
  }

  // Per-ticket owner gate for the ban button: this session must have proved
  // ownership of the ticket's own source channel (fail closed).
  function isOwnerFor(ticket: { source: { server: string; channel: string } }): boolean {
    return isChannelOwned(ticket.source.server, ticket.source.channel)
  }

  // Main channel pick mirroring the backend platform priority
  // (twitch > kick > vkvideo > wtv, see convex/authLib.ts). Used for the
  // purely-frontend streamer ticket.
  function pickMainChannel(channels: string[]): { server: string; channel: string } | null {
    const priority = ['twitch', 'kick', 'vkvideo', 'wtv']
    let best: { server: string; channel: string } | null = null
    let bestRank = Number.POSITIVE_INFINITY
    for (const c of channels) {
      const [server, channel] = c.split('/')
      if (!server || !channel) continue
      const rank = priority.indexOf(server)
      const r = rank === -1 ? Number.MAX_SAFE_INTEGER : rank
      if (r < bestRank) {
        bestRank = r
        best = { server, channel }
      }
    }
    return best
  }

  // Generates the streamer ticket for the main channel. With an authed
  // session the backend picks the channel by platform priority and stores
  // the ticket (upserts, so pressing again re-rolls). Without one the ticket
  // is generated purely in the frontend instead.
  async function addStreamer() {
    if (addingStreamer) return
    if (!lotoStore.gameId) {
      const pick = pickMainChannel(gameChannels)
      if (!pick) return
      addingStreamer = true
      try {
        lotoStore.addLocalStreamerTicket(
          pick.server as 'twitch' | 'kick' | 'vkvideo' | 'wtv',
          pick.channel,
        )
      } finally {
        addingStreamer = false
      }
      return
    }
    const gameId = lotoStore.gameId
    addingStreamer = true
    try {
      // Insert the mutation response immediately; the live subscription will
      // keep it reconciled afterwards.
      const result = await addStreamerTicket(convex, gameId as Id<'loto_games'>, pollParams())
      if (result.persisted) {
        if (lotoStore.gameId === gameId) {
          lotoStore.upsertConfirmedTicket(result.ticket as unknown as LotoTicketData)
        }
      } else {
        // The main channel is not owned by this session: generate the same
        // ticket locally and keep it out of backend history/ban operations.
        const pick = pickMainChannel(gameChannels)
        if (pick) {
          lotoStore.addLocalStreamerTicket(
            pick.server as 'twitch' | 'kick' | 'vkvideo' | 'wtv',
            pick.channel,
          )
        }
      }
    } catch (e) {
      console.error(e)
    } finally {
      addingStreamer = false
    }
  }

  // Tickets are created in the frontend from its chat polling. Owned-source
  // tickets are persisted via ticketSaver and reconciled from every backend
  // snapshot; unowned-source tickets stay local-only. Draws sync live too.

  $effect(() => {
    untrack(() => {
      authStore.connections.length = 0
    })
    store.connections.value.forEach((c) => {
      untrack(() => authStore.add(c))
    })
  })

  const vkConnections = $derived(
    store.connectedConnections.filter((connKey) => connKey.toLowerCase().startsWith('vkvideo')),
  )

  createQueries(() => {
    return {
      queries: vkConnections.map((connection) => {
        return {
          queryKey: ['vk-roles', connection],
          queryFn: async () => {
            const [server, channel] = connection.split('/')
            return fetchVkRoles(server as ChatServer, channel)
          },
        }
      }),
      combine: (results) => {
        results.forEach((result, id) => {
          const roles = result.data?.roles?.data?.rewards
          const conn = vkConnections[id]
          if (roles && roles.length > 0 && conn) {
            lotoStore.vkRolesRewards[conn] = roles
          }
        })
        return results
      },
    }
  })

  function addTime(seconds: number) {
    if (countdownTimer.state === 'finished') {
      countdownTimer.limitMs = 0
    }
    countdownTimer.limitMs += seconds * 1000
    if (countdownTimer.state !== 'active') {
      countdownTimer.start()
    }
  }

  $effect(() => {
    const messages = store.newMessages
    untrack(() => {
      messages.forEach(lotoStore.handleMessage)
    })
  })

  const streamerFirstTicket = $derived(lotoStore.streamerTickets[0])
  const streamerUser = $derived(
    streamerFirstTicket ? lotoStore.usersById.get(streamerFirstTicket.owner_id) : undefined,
  )

  const timerText = $derived(
    `${countdownTimer.remainingMinutesPart.toString().padStart(2, '0')}:${countdownTimer.remainingSecondsPart.toString().padStart(2, '0')}`,
  )
</script>

<svelte:head>
  <title>Лото: {lotoStore.ticketsOrdered.length} билетов зарегано</title>
  {#if lotoTheme.theme.fontHref}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
    <link rel="stylesheet" href={lotoTheme.theme.fontHref} />
  {/if}
</svelte:head>

<BgPattern5
  images={BackgroundImages}
  gap={40}
  staggered
  tileSize={50}
  polaroidChance={0}
  maxRotation={18}
  tapeChance={0}
  {...lotoTheme.theme.background ?? {}}
/>

<div class="dark flex flex-col items-center p-8">
  <Nav />
</div>
<div class="loto-app">
  {#if lotoStore.gameId}
    <LotoTicketsSync gameId={lotoStore.gameId} />
    <LotoGameSync gameId={lotoStore.gameId} />
  {/if}
  <LotoBansSync channels={gameChannels} />
  {#if lotoStore.backendSyncing}
    <div class="dark relative flex flex-col items-center justify-center gap-4 overflow-hidden p-6">
      <div class="loto-panel animate-pulse rounded-xl p-8 text-2xl">Загрузка игры…</div>
      <Button
        class="loto-panel loto-muted rounded-lg px-4 py-2 text-sm hover:brightness-110"
        onclick={() => {
          lotoStore.markTicketsLoaded()
          lotoStore.markGameLoaded()
        }}
      >
        Продолжить без загрузки
      </Button>
    </div>
  {:else}
    <div class="dark relative flex min-h-screen flex-col overflow-hidden p-6">
      {#if lotoStore.syncTimedOut}
        <div class="loto-banner-warning mx-auto mb-4 rounded-xl px-4 py-2 text-sm">
          Нет связи с сервером — игра в локальном режиме, история не сохраняется
        </div>
      {/if}
      {#if newGameError}
        <div
          class="loto-banner-danger mx-auto mb-4 flex items-center gap-3 rounded-xl px-4 py-2 text-sm"
        >
          <span>{newGameError}</span>
          <button
            class="ml-auto font-black opacity-70 hover:opacity-100"
            onclick={clearNewGameError}
            aria-label="Закрыть"
          >
            ×
          </button>
        </div>
      {/if}
      <div class="fixed top-6 left-6 z-10 flex flex-col gap-4">
        <LotoThemeSwitcher />
        <ConnectionDialog triggerClass="loto-connection-trigger" />
        <AuthDialog {authStore} />
        <div class="flex gap-2">
          <div class="flex-1">
            <LotoSettingsDialog />
          </div>
          <Button
            class="loto-action flex-1 rounded-xl px-4 py-2 text-sm font-black tracking-tighter uppercase shadow-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            onclick={startNewGame}
            disabled={newGamePending}
          >
            {newGamePending ? 'Создаём игру…' : 'Новая игра'}
          </Button>
        </div>
        {#if lotoStore.gameState === 'registration'}
          <div class="loto-panel flex flex-col gap-2 rounded-xl p-2">
            <div class="text-center">Таймер</div>
            <div class="flex gap-2">
              <Button
                class="loto-time-plus h-auto flex-1 rounded-xl px-4 py-2 text-sm font-black tracking-tighter uppercase shadow-lg transition-all hover:scale-105 active:scale-95"
                onclick={() => addTime(60)}
              >
                +1 мин
              </Button>
              <Button
                class="loto-time-half h-auto flex-1 rounded-xl px-4 py-2 text-sm font-black tracking-tighter uppercase shadow-lg transition-all hover:scale-105 active:scale-95"
                onclick={() => addTime(30)}
              >
                +30 сек
              </Button>
            </div>
          </div>
        {:else}
          <div class="loto-panel rounded-xl p-1">
            <PlatformTicketCounts tickets={lotoStore.ticketsOrdered} />
          </div>
        {/if}
        <LotoWinners />
      </div>

      <div class="absolute top-30 right-20 w-fit">
        {#if lotoStore.streamerTickets.length === 0 && canGenerateStreamerTicket}
          <Button
            class="loto-info rounded-xl border px-4 py-2 text-base font-medium shadow-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
            onclick={() => addStreamer()}
            disabled={addingStreamer}
          >
            {addingStreamer ? 'Добавляем…' : 'Получить билет стримера'}
          </Button>
        {:else if streamerUser}
          {#each lotoStore.streamerTickets as ticket (ticket.id)}
            <LotoTicket
              {ticket}
              user={streamerUser}
              matchedNumbers={lotoStore.drawnNumbers}
              lastRolledNumber={lotoStore.drawnNumbers[lotoStore.drawnNumbers.length - 1]}
              winnerMatchedNumbers={lotoStore.winner?.id === ticket.id
                ? lotoStore.winnerMatchedNumbers
                : []}
              showTimestamp={lotoStore.winnerCandidates.size > 1 &&
                lotoStore.winnerCandidates.has(ticket.id)}
            />
          {/each}
        {/if}
      </div>

      <div class="fixed top-6 right-8 z-50">
        <LotoLogo />
      </div>

      <div class="flex flex-1 flex-col items-center justify-start gap-8">
        {#if lotoStore.gameState === 'registration'}
          <div class="flex flex-col items-center gap-4">
            <div class="loto-panel rounded-xl px-6 py-3 shadow-lg">
              <p class="loto-accent text-xl font-medium">
                +лото в чат чтобы зарегаться
                <br />можно писать свои числа после +лото
              </p>
              <PlatformTicketCounts tickets={lotoStore.ticketsOrdered} />
            </div>
            <div class="flex items-center gap-6">
              <Button
                class="{countdownTimer.state !== 'active' && lotoStore.ticketsOrdered.length > 0
                  ? 'button-animate'
                  : ''} loto-start h-auto rounded-xl px-12 py-6 text-xl font-black tracking-tighter uppercase shadow-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-30"
                onclick={() => lotoStore.start()}
                disabled={lotoStore.ticketsOrdered.length === 0}
              >
                Начать
              </Button>
              {#if countdownTimer.limitMs > 0}
                <div>
                  <div
                    class="loto-timer-box flex h-16 items-center justify-center rounded-2xl border-2 px-6 shadow-lg transition-all {countdownTimer.remainingSeconds <=
                    30
                      ? 'loto-timer-box--danger animate-pulse'
                      : ''}"
                  >
                    <div class="flex items-center gap-2">
                      <div
                        class="loto-timer-text text-3xl font-black {countdownTimer.remainingSeconds <=
                        30
                          ? 'loto-timer-text--danger'
                          : ''}"
                      >
                        {timerText}
                      </div>
                    </div>
                  </div>
                </div>
              {/if}
            </div>
          </div>
        {:else}
          {#if lotoStore.winner}
            {@const winnerUser = lotoStore.usersById.get(lotoStore.winner.owner_id)}
            <div class="flex flex-col items-center gap-4">
              <LotoWinnerBanner user={winnerUser} name={lotoStore.winner.owner_name} />
              <Button
                class="loto-action h-auto rounded-xl px-6 py-4 text-xl font-black tracking-tighter uppercase shadow-xl transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
                onclick={startNewGame}
                disabled={newGamePending}
              >
                {newGamePending ? 'Создаём игру…' : 'Новая игра'}
              </Button>
            </div>
          {:else}
            {@const numStr = lotoStore.displayNextNumber || '00'}
            <div class="flex flex-col items-center gap-6">
              <div class="flex flex-col items-center gap-4 md:flex-row">
                <div
                  class="loto-panel loto-scoreboard flex flex-col items-center justify-center rounded-2xl border-2 p-4"
                >
                  <div class="flex gap-1">
                    <SlotDigit
                      target={numStr[0]}
                      duration={lotoConfig.value.roll_animation_time}
                      animationKey={lotoStore.isRolling ? lotoStore.displayNextNumber : null}
                      direction="up"
                      class="h-16 w-10"
                    />
                    <SlotDigit
                      target={numStr[1]}
                      duration={lotoConfig.value.roll_animation_time}
                      animationKey={lotoStore.isRolling ? lotoStore.displayNextNumber : null}
                      direction="down"
                      class="h-16 w-10"
                    />
                  </div>
                </div>

                <div>
                  <Button
                    class="loto-roll h-auto rounded-2xl px-8 py-8 text-xl font-black tracking-tighter uppercase shadow-lg transition-all hover:scale-105 active:scale-95 disabled:opacity-30"
                    onclick={() => lotoStore.rollNextNumber()}
                    disabled={lotoStore.drawPool.length === 0 || lotoStore.isRolling}
                  >
                    Ролл
                  </Button>
                </div>
              </div>
            </div>
          {/if}

          {#if lotoStore.drawnNumbers.length > 0}
            {@const fancyName =
              NumberToFancyName[lotoStore.drawnNumbers[lotoStore.drawnNumbers.length - 1]]}
            <div
              class="loto-panel flex max-w-2xl flex-col gap-3 rounded-2xl border p-4 shadow-inner"
            >
              {#if fancyName}
                <div class="flex items-center justify-center px-2">
                  <h2 class="text-lg font-semibold tracking-[0.3em] uppercase">{fancyName}</h2>
                </div>
              {/if}
              <div class="flex items-center justify-center px-2">
                <h2 class="loto-muted text-xs font-black tracking-[0.3em] uppercase">
                  Открыто {lotoStore.drawnNumbers.length}
                </h2>
              </div>
              <div class="flex flex-wrap justify-center gap-2">
                {#each lotoStore.drawnNumbers as num (num)}
                  {@const isWinnerMatch = lotoStore.winnerMatchedNumbers.includes(num)}
                  <div
                    class="loto-ball flex h-8 w-8 items-center justify-center rounded-lg font-black shadow-sm {isWinnerMatch
                      ? 'loto-ball--match'
                      : ''}"
                    in:fade={{ duration: 300 }}
                  >
                    {num}
                  </div>
                {/each}
              </div>
            </div>
          {:else}
            <div class="h-20"></div>
          {/if}
        {/if}

        <SuperGame />

        <div class="z-50 mb-50 ml-70 flex flex-wrap justify-center gap-4">
          {#each lotoStore.ticketsOrdered as ticket (ticket.id)}
            {@const user = lotoStore.usersById.get(ticket.owner_id)!}
            <div class="inline-grid gap-2" animate:flip={{ duration: 700 }} in:fade>
              <div class="col-start-1 row-start-1">
                <button
                  class="cursor-pointer transition-transform hover:scale-105"
                  onclick={() => {
                    if (lotoStore.openedChats.has(ticket.id)) {
                      lotoStore.openedChats.delete(ticket.id)
                    } else {
                      lotoStore.openedChats.add(ticket.id)
                    }
                  }}
                >
                  <LotoTicket
                    {ticket}
                    {user}
                    matchedNumbers={lotoStore.drawnNumbers}
                    lastRolledNumber={lotoStore.drawnNumbers[lotoStore.drawnNumbers.length - 1]}
                    winnerMatchedNumbers={lotoStore.winner?.id === ticket.id
                      ? lotoStore.winnerMatchedNumbers
                      : []}
                    showTimestamp={lotoStore.winnerCandidates.size > 1 &&
                      lotoStore.winnerCandidates.has(ticket.id)}
                  />
                </button>
              </div>
              {#if lotoStore.openedChats.has(ticket.id)}
                <TicketPanel {ticket} canBan={true} />
              {/if}
            </div>
          {/each}
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  @keyframes pulse-size {
    0%,
    100% {
      scale: 1;
    }
    50% {
      scale: 1.1;
    }
  }

  :global(.button-animate) {
    animation: pulse-size 1s ease-in-out infinite;
  }
</style>
