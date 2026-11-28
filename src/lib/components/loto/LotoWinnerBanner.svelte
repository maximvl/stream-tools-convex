<script lang="ts">
  import type { ChatUser } from '$lib/types'
  import { scale, fly } from 'svelte/transition'
  import PlayerName from './PlayerName.svelte'
  import { lotoTheme } from '$lib/stores/lotoTheme.svelte'

  type Props = {
    user?: ChatUser
    name: string
  }

  let { user, name }: Props = $props()

  function makeConfetti() {
    const colors = lotoTheme.theme.confettiColors
    return Array.from({ length: 50 }, (_, i) => ({
      id: `${Date.now()}-${i}`,
      color: colors[Math.floor(Math.random() * colors.length)],
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: Math.random() * 8 + 4,
      rotation: Math.random() * 360,
    }))
  }

  let confettiPieces = $state(makeConfetti())

  $effect(() => {
    const interval = setInterval(() => {
      confettiPieces = makeConfetti()
    }, 5000)

    return () => clearInterval(interval)
  })
</script>

<div class="relative flex flex-col items-center gap-6">
  <div class="absolute inset-0">
    {#each confettiPieces as piece (piece.id)}
      <div
        class="confetti absolute"
        style="
          background-color: {piece.color};
          left: {piece.left}%;
          top: {piece.top}%;
          width: {piece.size}px;
          height: {piece.size}px;
          transform: rotate({piece.rotation}deg);
        "
      ></div>
    {/each}
  </div>

  <div
    class="loto-winner-card relative z-10 flex flex-col items-center justify-center rounded-3xl border-2 p-8"
    in:fly={{ y: -50, duration: 800, easing: (t) => t * (2 - t) }}
  >
    <div
      class="flex flex-col items-center"
      in:scale={{ start: 0.5, duration: 800, easing: (t) => t * (2 - t) }}
    >
      <div class="loto-winner-emoji mb-4 animate-bounce text-6xl" style="animation-duration: 1s;">
        🎉
      </div>
      <h1 class="loto-winner-title loto-display mb-4 animate-pulse text-4xl font-black">
        ПОБЕДИТЕЛЬ!
      </h1>
      <PlayerName {user} {name} class="loto-winner-name text-2xl" />
    </div>
  </div>
</div>

<style>
  .loto-winner-card {
    background-color: var(--loto-winner-bg);
    border-color: var(--loto-winner-border);
    color: var(--loto-winner-fg);
    box-shadow:
      0 0 0 4px var(--loto-winner-ring),
      0 25px 50px -12px rgb(0 0 0 / 0.25);
  }

  .loto-winner-title {
    color: var(--loto-winner-title);
  }

  .loto-winner-emoji {
    display: var(--loto-winner-emoji-display);
  }

  @keyframes confetti {
    0% {
      transform: translateY(0) rotate(0deg);
      opacity: 1;
    }
    60% {
      opacity: 0;
    }
    100% {
      transform: translateY(-200px) rotate(720deg);
      opacity: 0;
    }
  }

  :global(.confetti) {
    position: absolute;
    animation: confetti 5s ease-out forwards;
    border-radius: 2px;
  }
</style>
