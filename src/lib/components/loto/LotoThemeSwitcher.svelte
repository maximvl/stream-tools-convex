<script lang="ts">
  import { LOTO_THEMES } from './themes'
  import { lotoTheme } from '$lib/stores/lotoTheme.svelte'

  function onChange(event: Event) {
    lotoTheme.set((event.currentTarget as HTMLSelectElement).value)
  }
</script>

{#if LOTO_THEMES.length > 1}
  <label class="loto-theme-switch" title={lotoTheme.theme.description}>
    <span class="loto-theme-switch-label">Тема</span>
    <span class="loto-theme-switch-value">{lotoTheme.theme.name}</span>
    <span class="loto-theme-switch-chevron" aria-hidden="true">▾</span>
    <select value={lotoTheme.id} onchange={onChange} aria-label="Тема оформления лото">
      {#each LOTO_THEMES as theme (theme.id)}
        <option value={theme.id} title={theme.description}>{theme.name}</option>
      {/each}
    </select>
  </label>
{/if}
