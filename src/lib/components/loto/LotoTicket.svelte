<script lang="ts">
  import type { ChatServer, ChatUser } from '$lib/types'
  import { cn } from '$lib/utils'
  import PlayerName from './PlayerName.svelte'
  import UserBadges from './UserBadges.svelte'
  import * as Tooltip from '$lib/components/ui/tooltip'
  import type { LotoTicket } from './types'
  import { TrophyIcon } from '@lucide/svelte'
  import { getLotoStore } from '$lib/stores/lotoStore.svelte'
  import { lotoTheme } from '$lib/stores/lotoTheme.svelte'
  import ServerIcon from '../common/ServerIcon.svelte'

  type Props = {
    ticket: LotoTicket
    user: ChatUser
    matchedNumbers?: string[]
    lastRolledNumber?: string
    winnerMatchedNumbers?: string[]
    class?: string
    showTimestamp?: boolean
  }

  let {
    ticket,
    user,
    matchedNumbers = [],
    lastRolledNumber,
    winnerMatchedNumbers = [],
    class: className,
    showTimestamp = false,
  }: Props = $props()

  const isMatched = (num: string) => matchedNumbers.includes(num)
  const isLastRolledMatch = (num: string) => num === lastRolledNumber
  const isWinnerMatch = (num: string) => winnerMatchedNumbers.includes(num)

  const lotoStore = getLotoStore()

  const userWinsTimestamps = $derived(lotoStore.winsByUser[ticket.owner_name] || [])

  // Hash function to convert username to a number
  function hashString(str: string): number {
    let hash = 0
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i)
      hash = (hash << 5) - hash + char
      hash = hash & hash // Convert to 32bit integer
    }
    return Math.abs(hash)
  }

  // Ticket color comes from the active theme; themes decide how many
  // palettes exist, so adding one never requires touching this component.
  const palette = $derived(
    lotoTheme.theme.ticketPalettes[
      hashString(user.displayName) % lotoTheme.theme.ticketPalettes.length
    ],
  )

  function formatTime(timestamp: number) {
    const formatter = new Intl.DateTimeFormat('ru-RU', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
    const parts = formatter.formatToParts(new Date(timestamp * 1000))
    return parts
      .filter((p) => p.type !== 'literal' || p.value.trim() !== 'г.')
      .map((p) => (p.value.endsWith('.') ? p.value.slice(0, -1) : p.value))
      .join('')
  }
</script>

<div
  class={cn(
    'loto-ticket flex w-fit flex-col gap-3 rounded-xl border p-4 transition-all',
    className,
  )}
  style="--loto-ticket-bg: {palette.bg}; --loto-ticket-border: {palette.border}; --loto-ticket-shadow: {palette.shadow}; --loto-ticket-glow: {palette.glow}"
>
  <div class="flex items-center justify-between gap-4">
    <div class="flex items-center gap-2 text-xl">
      <UserBadges {user} />
      <PlayerName {user} name={ticket.owner_name} class="loto-player-name truncate" />
    </div>
    <div class="flex items-center gap-2">
      {#if ticket.type === 'points'}
        <span
          class="loto-ticket-badge shrink-0 rounded-full px-2 py-0.5 text-sm font-black tracking-wider uppercase"
        >
          Бонус
        </span>
      {/if}
      {#if userWinsTimestamps.length > 0}
        <Tooltip.Root>
          <Tooltip.Trigger>
            <div
              class="loto-ticket-trophy inline-flex items-center gap-2 rounded-full border px-3 py-1 shadow"
            >
              <TrophyIcon class="h-4 w-4" />
              <span class="font-bold">{userWinsTimestamps.length}</span>
            </div>
          </Tooltip.Trigger>
          <Tooltip.Content>
            <div class="flex flex-col gap-2">
              <p>Выигрывал {userWinsTimestamps.length} раз</p>
              {#each userWinsTimestamps as winner (winner.id)}
                {@const [server, channel] = winner.stream_channel.split('/')}
                <div class="flex items-center gap-2">
                  <div>{formatTime(winner.created_at)}</div>
                  <ServerIcon
                    server={server as ChatServer}
                    {channel}
                    class="h-4 w-4"
                    status="connected"
                  />
                </div>
              {/each}
            </div>
          </Tooltip.Content>
        </Tooltip.Root>
      {/if}
      <ServerIcon
        server={ticket.source.server}
        channel={ticket.source.channel}
        class="h-6 w-6 shrink-0 transition-opacity hover:opacity-100"
        status="connected"
      />
    </div>
  </div>

  <div class="flex flex-nowrap gap-1.5">
    {#each ticket.value as num, id (id)}
      <div
        class={cn(
          'loto-ticket-cell flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 text-2xl font-normal transition-all duration-300',
          isWinnerMatch(num)
            ? 'loto-ticket-cell--win scale-110'
            : isLastRolledMatch(num)
              ? 'loto-ticket-cell--last scale-110'
              : isMatched(num)
                ? 'loto-ticket-cell--match scale-105'
                : '',
        )}
      >
        {num}
      </div>
    {/each}
  </div>
  {#if showTimestamp}
    <div class="loto-mono text-sm">
      Выдан {new Date(ticket.created_at).toLocaleString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        fractionalSecondDigits: 3,
        hour12: false,
      })}
    </div>
  {/if}
</div>

<style>
  .loto-ticket {
    background-color: var(--loto-ticket-bg);
    border-color: var(--loto-ticket-border);
    box-shadow: 0 1px 2px 0 var(--loto-ticket-shadow);
    color: var(--loto-ticket-fg);
  }

  .loto-ticket:hover {
    box-shadow: 0 8px 20px -6px var(--loto-ticket-glow);
  }

  .loto-ticket-cell {
    background-color: var(--loto-ticket-cell-bg);
    border-color: var(--loto-ticket-cell-border);
    color: var(--loto-ticket-cell-fg);
  }

  .loto-ticket-cell--match {
    background-color: var(--loto-ticket-match-bg);
    border-color: var(--loto-ticket-match-border);
    color: var(--loto-ticket-match-fg);
  }

  .loto-ticket-cell--last {
    background-color: var(--loto-ticket-last-bg);
    border-color: var(--loto-ticket-last-border);
    color: var(--loto-ticket-last-fg);
  }

  .loto-ticket-cell--win {
    background-color: var(--loto-ticket-win-bg);
    border-color: var(--loto-ticket-win-border);
    color: var(--loto-ticket-win-fg);
  }

  .loto-ticket-badge {
    background-color: var(--loto-badge-bg);
    color: var(--loto-badge-fg);
  }

  .loto-ticket-trophy {
    background-color: var(--loto-trophy-bg);
    border-color: var(--loto-trophy-border);
    color: var(--loto-trophy-fg);
  }
</style>
