// Loto page themes.
//
// A theme is a flat set of CSS custom properties (all prefixed `--loto-`)
// plus a few structured bits that cannot live in CSS (ticket palettes are
// picked per username in JS, confetti colors are rendered inline).
//
// To add a theme: append one object to `LOTO_THEMES` and set every token.
// Components only ever read the tokens/classes, never hardcoded colors.

export type LotoTicketPalette = {
  bg: string
  border: string
  shadow: string
  glow: string
}

export type LotoThemeBackground = {
  opacity?: number
  hoverOpacity?: number
  overlay?: string
  backgroundColor?: string
}

export type LotoTheme = {
  id: string
  name: string
  description: string
  /** Optional Google Fonts stylesheet, loaded only while this theme is active. */
  fontHref?: string
  /** CSS custom properties applied to <html> while the loto page is mounted. */
  vars: Record<string, string>
  /** One palette per ticket, picked by a hash of the player name. */
  ticketPalettes: LotoTicketPalette[]
  confettiColors: string[]
  /** Props forwarded to BgPattern5 (the photo collage behind the page). */
  background?: LotoThemeBackground
}

const classic: LotoTheme = {
  id: 'classic',
  name: 'Классика',
  description: 'Текущее оформление: тёмный зал, цветные карточки билетов.',
  vars: {
    '--loto-font-body': 'ui-sans-serif, system-ui, sans-serif',
    '--loto-font-display': 'inherit',
    '--loto-font-mono': 'ui-monospace, SFMono-Regular, Menlo, monospace',

    '--loto-text': 'oklch(0.984 0.003 247.858)',
    '--loto-muted': 'oklch(0.704 0.04 256.788)',

    '--loto-panel-bg': '#1e293b',
    '--loto-panel-border': 'oklch(0.929 0.013 255.508 / 60%)',
    '--loto-panel-shadow': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
    '--loto-inset-bg': 'oklch(0.129 0.042 264.695)',
    '--loto-inset-border': 'oklch(0.929 0.013 255.508 / 40%)',
    '--loto-pill-bg': 'rgb(255 255 255 / 0.06)',

    '--loto-accent': 'oklch(0.929 0.013 255.508)',
    '--loto-accent-soft': 'oklch(0.929 0.013 255.508 / 40%)',

    '--loto-action-bg': '#d97706',
    '--loto-action-hover': '#f59e0b',
    '--loto-action-fg': '#ffffff',
    '--loto-start-bg': '#16a34a',
    '--loto-start-hover': '#22c55e',
    '--loto-start-fg': '#ffffff',
    '--loto-roll-bg': 'oklch(0.929 0.013 255.508)',
    '--loto-roll-hover': '#ffffff',
    '--loto-roll-fg': 'oklch(0.208 0.042 265.755)',
    '--loto-info-bg': '#083344',
    '--loto-info-hover': '#164e63',
    '--loto-info-border': '#155e75',
    '--loto-info-fg': '#a5f3fc',
    '--loto-time-plus-bg': '#2563eb',
    '--loto-time-plus-hover': '#3b82f6',
    '--loto-time-plus-fg': '#ffffff',
    '--loto-time-half-bg': '#9333ea',
    '--loto-time-half-hover': '#a855f7',
    '--loto-time-half-fg': '#ffffff',

    '--loto-timer-bg': '#1e293b',
    '--loto-timer-border': 'oklch(0.929 0.013 255.508 / 60%)',
    '--loto-timer-fg': 'oklch(0.929 0.013 255.508)',
    '--loto-timer-danger-bg': '#7f1d1d',
    '--loto-timer-danger-border': '#ef4444',
    '--loto-timer-danger-fg': '#ef4444',

    '--loto-ball-bg': 'oklch(0.129 0.042 264.695)',
    '--loto-ball-border': 'oklch(0.929 0.013 255.508 / 40%)',
    '--loto-ball-fg': 'oklch(0.929 0.013 255.508)',
    '--loto-ball-match-bg': 'rgb(34 197 94 / 0.4)',
    '--loto-ball-match-border': 'rgb(34 197 94 / 0.8)',
    '--loto-ball-match-fg': '#22c55e',
    '--loto-ball-match-shadow': '0 10px 15px -3px rgb(34 197 94 / 0.4)',

    '--loto-warning-bg': 'rgb(69 26 3 / 0.6)',
    '--loto-warning-border': 'rgb(245 158 11 / 0.6)',
    '--loto-warning-fg': '#fde68a',
    '--loto-danger-bg': 'rgb(69 10 10 / 0.6)',
    '--loto-danger-border': 'rgb(239 68 68 / 0.6)',
    '--loto-danger-fg': '#fecaca',

    '--loto-ticket-fg': '#ffffff',
    '--loto-ticket-cell-bg': '#1e293b',
    '--loto-ticket-cell-border': '#334155',
    '--loto-ticket-cell-fg': '#cbd5e1',
    '--loto-ticket-match-bg': '#facc15',
    '--loto-ticket-match-border': '#facc15',
    '--loto-ticket-match-fg': '#422006',
    '--loto-ticket-last-bg': '#f97316',
    '--loto-ticket-last-border': '#f97316',
    '--loto-ticket-last-fg': '#431407',
    '--loto-ticket-win-bg': '#22c55e',
    '--loto-ticket-win-border': '#22c55e',
    '--loto-ticket-win-fg': '#052e16',
    '--loto-badge-bg': '#1e293b',
    '--loto-badge-fg': '#ca8a04',
    '--loto-trophy-bg': '#713f12',
    '--loto-trophy-border': '#eab308',
    '--loto-trophy-fg': '#fef08a',

    '--loto-winner-bg': 'rgb(113 63 18 / 0.6)',
    '--loto-winner-border': '#eab308',
    '--loto-winner-ring': 'rgb(234 179 8 / 0.5)',
    '--loto-winner-fg': '#ffffff',
    '--loto-winner-title': '#facc15',
    '--loto-winner-emoji-display': 'block',

    '--loto-digit-bg': 'transparent',
    '--loto-digit-border': 'transparent',
    '--loto-digit-fg': 'inherit',

    '--loto-logo-gradient': 'linear-gradient(90deg, #c084fc, #f472b6, #fb923c)',
    '--loto-logo-glow': 'linear-gradient(90deg, #a855f7, #ec4899, #f97316)',
    '--loto-logo-badge-bg': 'linear-gradient(135deg, #9333ea, #db2777)',
    '--loto-logo-badge-fg': '#ffffff',
    '--loto-logo-badge-shadow': '0 10px 15px -3px rgb(0 0 0 / 0.1)',
    '--loto-logo-badge-radius': '9999px',
    '--loto-logo-badge-mark': '""',
    '--loto-logo-emoji-display': 'inline',
    '--loto-logo-title-tracking': '-0.05em',
    '--loto-logo-font-style': 'italic',
    '--loto-logo-dot-1': 'linear-gradient(90deg, #a855f7, #ec4899)',
    '--loto-logo-dot-2': 'linear-gradient(90deg, #ec4899, #f97316)',
    '--loto-logo-dot-3': 'linear-gradient(90deg, #f97316, #facc15)',
  },
  ticketPalettes: [
    { bg: '#9f1239', border: '#881337', shadow: '#4c0519', glow: '#881337' },
    { bg: '#9a3412', border: '#7c2d12', shadow: '#431407', glow: '#7c2d12' },
    { bg: '#854d0e', border: '#713f12', shadow: '#422006', glow: '#713f12' },
    { bg: '#064e3b', border: '#064e3b', shadow: '#022c22', glow: '#064e3b' },
    { bg: '#115e59', border: '#115e59', shadow: '#042f2e', glow: '#115e59' },
    { bg: '#3730a3', border: '#312e81', shadow: '#1e1b4b', glow: '#312e81' },
    { bg: '#6b21a8', border: '#581c87', shadow: '#3b0764', glow: '#581c87' },
  ],
  confettiColors: ['#FFD700', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'],
}

const broadcast: LotoTheme = {
  id: 'broadcast',
  name: 'Прямой эфир',
  description: 'Тираж 1975-го: бумажные билеты, сигнальный красный, янтарное табло.',
  fontHref:
    'https://fonts.googleapis.com/css2?family=Oswald:wght@500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap',
  vars: {
    '--loto-font-body': 'ui-sans-serif, system-ui, sans-serif',
    '--loto-font-display': "'Oswald', 'Arial Narrow', ui-sans-serif, sans-serif",
    '--loto-font-mono': "'IBM Plex Mono', ui-monospace, monospace",

    '--loto-text': '#efe5ce',
    '--loto-muted': '#b3a78e',

    '--loto-panel-bg': '#1b1712',
    '--loto-panel-border': 'rgb(239 229 206 / 22%)',
    '--loto-panel-shadow': '4px 5px 0 rgb(0 0 0 / 50%)',
    '--loto-inset-bg': '#080705',
    '--loto-inset-border': 'rgb(239 229 206 / 16%)',
    '--loto-pill-bg': 'rgb(239 229 206 / 8%)',

    '--loto-accent': '#f4a63a',
    '--loto-accent-soft': 'rgb(244 166 58 / 50%)',

    '--loto-action-bg': '#d9412a',
    '--loto-action-hover': '#e64f36',
    '--loto-action-fg': '#fff3e4',
    '--loto-start-bg': '#efe5ce',
    '--loto-start-hover': '#fff8ea',
    '--loto-start-fg': '#17140f',
    '--loto-roll-bg': '#d9412a',
    '--loto-roll-hover': '#e64f36',
    '--loto-roll-fg': '#fff3e4',
    '--loto-info-bg': '#2f49c8',
    '--loto-info-hover': '#3b57d6',
    '--loto-info-border': '#2f49c8',
    '--loto-info-fg': '#f2f0e6',
    '--loto-time-plus-bg': '#f4a63a',
    '--loto-time-plus-hover': '#ffbf5e',
    '--loto-time-plus-fg': '#17140f',
    '--loto-time-half-bg': '#2f49c8',
    '--loto-time-half-hover': '#3b57d6',
    '--loto-time-half-fg': '#f2f0e6',

    '--loto-timer-bg': '#080705',
    '--loto-timer-border': 'rgb(239 229 206 / 16%)',
    '--loto-timer-fg': '#f4a63a',
    '--loto-timer-danger-bg': '#2a0d09',
    '--loto-timer-danger-border': '#d9412a',
    '--loto-timer-danger-fg': '#ff8a6e',

    '--loto-ball-bg': '#efe5ce',
    '--loto-ball-border': '#17140f',
    '--loto-ball-fg': '#17140f',
    '--loto-ball-match-bg': '#2f49c8',
    '--loto-ball-match-border': '#1c2c7a',
    '--loto-ball-match-fg': '#f2f0e6',
    '--loto-ball-match-shadow': '2px 2px 0 rgb(0 0 0 / 45%)',

    '--loto-warning-bg': 'rgb(58 36 8 / 85%)',
    '--loto-warning-border': '#f4a63a',
    '--loto-warning-fg': '#ffd79a',
    '--loto-danger-bg': 'rgb(58 12 8 / 85%)',
    '--loto-danger-border': '#d9412a',
    '--loto-danger-fg': '#ffb4a2',

    '--loto-ticket-fg': '#17140f',
    '--loto-ticket-cell-bg': 'transparent',
    '--loto-ticket-cell-border': 'rgb(23 20 15 / 55%)',
    '--loto-ticket-cell-fg': '#17140f',
    '--loto-ticket-match-bg': '#d9412a',
    '--loto-ticket-match-border': '#7c1d11',
    '--loto-ticket-match-fg': '#fff4e6',
    '--loto-ticket-last-bg': '#17140f',
    '--loto-ticket-last-border': '#000000',
    '--loto-ticket-last-fg': '#efe5ce',
    '--loto-ticket-win-bg': '#2f49c8',
    '--loto-ticket-win-border': '#1c2c7a',
    '--loto-ticket-win-fg': '#f2f0e6',
    '--loto-badge-bg': '#17140f',
    '--loto-badge-fg': '#f4a63a',
    '--loto-trophy-bg': '#17140f',
    '--loto-trophy-border': '#f4a63a',
    '--loto-trophy-fg': '#ffd79a',

    '--loto-winner-bg': '#efe5ce',
    '--loto-winner-border': '#d9412a',
    '--loto-winner-ring': 'rgb(47 73 200 / 60%)',
    '--loto-winner-fg': '#17140f',
    '--loto-winner-title': '#d9412a',
    '--loto-winner-emoji-display': 'none',

    '--loto-digit-bg': 'transparent',
    '--loto-digit-border': 'transparent',
    '--loto-digit-fg': '#f4a63a',

    '--loto-logo-gradient': 'linear-gradient(90deg, #efe5ce, #f4a63a, #d9412a)',
    '--loto-logo-glow': 'linear-gradient(90deg, #d9412a, #f4a63a, #2f49c8)',
    '--loto-logo-badge-bg': '#d9412a',
    '--loto-logo-badge-fg': '#fff3e4',
    '--loto-logo-badge-shadow': '3px 3px 0 #000000',
    '--loto-logo-badge-radius': '4px',
    '--loto-logo-badge-mark': '"7"',
    '--loto-logo-emoji-display': 'none',
    '--loto-logo-title-tracking': '0.02em',
    '--loto-logo-font-style': 'normal',
    '--loto-logo-dot-1': '#d9412a',
    '--loto-logo-dot-2': '#f4a63a',
    '--loto-logo-dot-3': '#2f49c8',
  },
  ticketPalettes: [
    { bg: '#efe5ce', border: '#17140f', shadow: 'rgb(0 0 0 / 55%)', glow: 'rgb(0 0 0 / 45%)' },
    { bg: '#e7dcc4', border: '#17140f', shadow: 'rgb(0 0 0 / 55%)', glow: 'rgb(0 0 0 / 45%)' },
    { bg: '#ecd9c9', border: '#17140f', shadow: 'rgb(0 0 0 / 55%)', glow: 'rgb(0 0 0 / 45%)' },
  ],
  confettiColors: ['#d9412a', '#f4a63a', '#2f49c8', '#efe5ce', '#17140f'],
  background: {
    opacity: 0.16,
    hoverOpacity: 0.35,
    overlay: 'rgba(16, 14, 11, 0.82)',
    backgroundColor: '#100e0b',
  },
}

export const LOTO_THEMES: LotoTheme[] = [classic, broadcast]

export const DEFAULT_LOTO_THEME_ID = classic.id

export function getLotoTheme(id: string | null | undefined): LotoTheme {
  return LOTO_THEMES.find((theme) => theme.id === id) ?? classic
}
