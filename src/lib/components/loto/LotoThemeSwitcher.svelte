<script lang="ts">
  import { LOTO_THEMES } from './themes'
  import { lotoTheme } from '$lib/stores/lotoTheme.svelte'

  let open = $state(false)
  let root: HTMLDivElement | undefined = $state()
  let trigger: HTMLButtonElement | undefined = $state()

  function selectTheme(id: string) {
    lotoTheme.set(id)
    open = false
    trigger?.focus()
  }

  $effect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (root && !root.contains(event.target as Node)) open = false
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        open = false
        trigger?.focus()
      }
    }
    window.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  })
</script>

{#if LOTO_THEMES.length > 1}
  <div class="loto-theme-switch" bind:this={root}>
    <button
      bind:this={trigger}
      type="button"
      class="loto-theme-switch-trigger"
      aria-haspopup="listbox"
      aria-expanded={open}
      title={lotoTheme.theme.description}
      onclick={() => (open = !open)}
    >
      <span class="loto-theme-switch-label">Тема</span>
      <span class="loto-theme-switch-value">{lotoTheme.theme.name}</span>
      <span class="loto-theme-switch-chevron" class:is-open={open} aria-hidden="true">▾</span>
    </button>

    {#if open}
      <ul class="loto-theme-options" role="listbox" aria-label="Тема оформления лото">
        {#each LOTO_THEMES as theme (theme.id)}
          <li>
            <button
              type="button"
              role="option"
              aria-selected={theme.id === lotoTheme.id}
              class="loto-theme-option"
              title={theme.description}
              onclick={() => selectTheme(theme.id)}
            >
              <span
                class="loto-theme-swatch"
                style="background: linear-gradient(135deg, {theme.vars['--loto-accent']} 45%, {theme
                  .vars['--loto-panel-bg']} 45%)"
              ></span>
              <span class="loto-theme-option-name">{theme.name}</span>
              {#if theme.id === lotoTheme.id}
                <span class="loto-theme-option-check" aria-hidden="true">✓</span>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}
