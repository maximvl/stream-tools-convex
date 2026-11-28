<script lang="ts">
  // Reactive subscription to backend tickets for one game instance.
  // Mounted conditionally (only when a gameId exists) because this
  // convex-svelte version has no 'skip' support in useQuery.
  //
  // The backend is authoritative for persisted tickets. Every payload is
  // applied; the store keeps unowned/pending local tickets on top so a new
  // ticket is never lost while its save is in flight.
  import { useQuery } from 'convex-svelte'
  import { untrack } from 'svelte'
  import { api } from '../../../../convex/_generated/api.js'
  import type { Id } from '../../../../convex/_generated/dataModel.js'
  import { getLotoStore } from '$lib/stores/lotoStore.svelte'
  import type { LotoTicket } from './types'

  let { gameId }: { gameId: string } = $props()

  const lotoStore = getLotoStore()
  const tickets = useQuery(api.loto.list, () => ({
    game_id: gameId as Id<'loto_games'>,
  }))

  $effect(() => {
    // Settle (data or error) ends the loading state; on error the UI
    // simply shows the empty state instead of spinning forever.
    if (tickets.data !== undefined || tickets.error) {
      untrack(() => {
        lotoStore.markTicketsLoaded()
      })
    }
    const data = tickets.data?.tickets
    if (data === undefined) return
    // Every backend snapshot is authoritative for persisted tickets. The
    // store keeps unowned/pending local tickets on top, so live updates from
    // another tab reconcile without overwriting frontend-only rows.
    untrack(() => {
      lotoStore.setRemoteTickets(data as LotoTicket[])
    })
  })
</script>
