// Reactive loto theme selection, persisted per browser and shared across tabs.
// Kept separate from `lotoStore` because theming is pure UI state and the
// ticket components need to read the active palettes without prop drilling.

import {
  DEFAULT_LOTO_THEME_ID,
  getLotoTheme,
  LOTO_THEMES,
  type LotoTheme,
} from '$lib/components/loto/themes'

const STORAGE_KEY = 'convex-app:loto-theme'

// The pre-rename id is still in some users' localStorage.
const LEGACY_THEME_IDS: Record<string, string> = { classic: 'neon', teletext: 'arcade' }

function normalizeThemeId(id: string | null | undefined): string {
  if (id && LOTO_THEMES.some((theme) => theme.id === id)) return id
  return (id && LEGACY_THEME_IDS[id]) || DEFAULT_LOTO_THEME_ID
}

function readStoredThemeId(): string {
  if (typeof localStorage === 'undefined') return DEFAULT_LOTO_THEME_ID
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    const normalized = normalizeThemeId(stored)
    if (stored !== null && stored !== normalized) localStorage.setItem(STORAGE_KEY, normalized)
    return normalized
  } catch {
    return DEFAULT_LOTO_THEME_ID
  }
}

let currentId = $state(readStoredThemeId())

if (typeof window !== 'undefined') {
  // Another tab switched the theme: follow it live.
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    currentId = normalizeThemeId(event.newValue)
  })
}

export const lotoTheme = {
  get id(): string {
    return currentId
  },
  get theme(): LotoTheme {
    return getLotoTheme(currentId)
  },
  set(id: string) {
    const next = getLotoTheme(id)
    currentId = next.id
    try {
      localStorage.setItem(STORAGE_KEY, next.id)
    } catch {
      // Private mode / quota: switching still works for this session.
    }
  },
}

/**
 * Applies the theme's tokens to <html> so they also reach portaled UI
 * (dialogs) and fixed layers. Returns a cleanup that removes exactly the
 * tokens it set. Namespaced `--loto-*` names cannot affect other pages.
 */
export function applyLotoTheme(theme: LotoTheme): () => void {
  if (typeof document === 'undefined') return () => {}
  const root = document.documentElement
  const keys = Object.keys(theme.vars)
  root.dataset.lotoTheme = theme.id
  for (const key of keys) root.style.setProperty(key, theme.vars[key])
  return () => {
    for (const key of keys) root.style.removeProperty(key)
    if (root.dataset.lotoTheme === theme.id) delete root.dataset.lotoTheme
  }
}
