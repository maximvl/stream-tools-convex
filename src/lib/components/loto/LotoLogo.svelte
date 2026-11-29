<script lang="ts">
  import { cn } from '$lib/utils'
  import { onMount, onDestroy } from 'svelte'

  type Props = {
    class?: string
  }

  let { class: className }: Props = $props()
  let isAnimating = $state(false)
  let intervalId: number | undefined

  const startAnimation = () => {
    isAnimating = true
    setTimeout(() => {
      isAnimating = false
    }, 2500)
  }

  onMount(() => {
    startAnimation()
    intervalId = window.setInterval(startAnimation, 9000)
  })

  onDestroy(() => {
    if (intervalId) {
      clearInterval(intervalId)
    }
  })
</script>

<div class={cn('loto-logo relative flex items-center justify-center gap-4', className)}>
  <div class="relative">
    <div
      class="loto-logo-glow absolute inset-0 animate-pulse rounded-full opacity-50 blur-xl"
    ></div>
    <div
      class="loto-logo-badge relative flex h-24 w-24 items-center justify-center text-4xl font-black shadow-lg"
      class:animate-fun-bounce={isAnimating}
    >
      <span class="loto-logo-emoji">🎱</span>
    </div>
  </div>
  <div class="flex flex-col">
    <h1
      class="loto-logo-title bg-clip-text text-6xl font-black text-transparent uppercase"
      class:animate-vibrant-shimmer={isAnimating}
    >
      Лото&nbsp;
    </h1>
    <div class="flex gap-2">
      <div
        class="loto-logo-dot loto-logo-dot--1 h-2 w-4 rounded-full"
        class:animate-dot-bounce={isAnimating}
        style="animation-delay: 0s;"
      ></div>
      <div
        class="loto-logo-dot loto-logo-dot--2 h-2 w-4 rounded-full"
        class:animate-dot-bounce={isAnimating}
        style="animation-delay: 0.1s;"
      ></div>
      <div
        class="loto-logo-dot loto-logo-dot--3 h-2 w-4 rounded-full"
        class:animate-dot-bounce={isAnimating}
        style="animation-delay: 0.2s;"
      ></div>
    </div>
  </div>
</div>

<style>
  .loto-logo-glow {
    background-image: var(--loto-logo-glow);
  }

  .loto-logo-badge {
    background: var(--loto-logo-badge-bg);
    color: var(--loto-logo-badge-fg);
    border-radius: var(--loto-logo-badge-radius);
    box-shadow: var(--loto-logo-badge-shadow);
    font-family: var(--loto-font-display);
  }

  .loto-logo-badge::after {
    content: var(--loto-logo-badge-mark);
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    line-height: 1;
    transform: translateY(var(--loto-logo-badge-mark-shift, 0px));
  }

  .loto-logo-emoji {
    display: var(--loto-logo-emoji-display);
  }

  .loto-logo-title {
    background-image: var(--loto-logo-gradient);
    font-family: var(--loto-font-display);
    font-style: var(--loto-logo-font-style);
    letter-spacing: var(--loto-logo-title-tracking);
  }

  .loto-logo-dot--1 {
    background: var(--loto-logo-dot-1);
  }

  .loto-logo-dot--2 {
    background: var(--loto-logo-dot-2);
  }

  .loto-logo-dot--3 {
    background: var(--loto-logo-dot-3);
  }

  @keyframes fun-bounce {
    0%,
    100% {
      transform: scale(1) rotate(0deg);
      box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1);
    }
    25% {
      transform: scale(1.1) rotate(-5deg);
      box-shadow: 0 25px 30px -5px rgb(0 0 0 / 0.3);
    }
    50% {
      transform: scale(1.05) rotate(5deg);
      box-shadow: 0 20px 25px -5px rgb(0 0 0 / 0.25);
    }
    75% {
      transform: scale(1.1) rotate(-3deg);
      box-shadow: 0 25px 30px -5px rgb(0 0 0 / 0.3);
    }
  }

  @keyframes vibrant-shimmer {
    0% {
      background-position: -200% center;
      filter: brightness(1);
    }
    50% {
      filter: brightness(1.2);
    }
    100% {
      background-position: 200% center;
      filter: brightness(1);
    }
  }

  @keyframes dot-bounce {
    0%,
    100% {
      transform: translateY(0);
    }
    50% {
      transform: translateY(-8px);
    }
  }

  .animate-fun-bounce {
    animation: fun-bounce 2.5s ease-in-out;
  }

  .animate-vibrant-shimmer {
    background-size: 200% auto;
    animation: vibrant-shimmer 2s ease-in-out;
  }

  .animate-dot-bounce {
    animation: dot-bounce 0.6s ease-in-out;
  }
</style>
