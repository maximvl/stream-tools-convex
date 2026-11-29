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

const neon: LotoTheme = {
  id: 'neon',
  name: 'Неон',
  description: 'Тёмный зал и неоновые акценты: цветные билеты, градиентный логотип.',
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
    hoverOpacity: 1,
    overlay: 'rgba(16, 14, 11, 0.45)',
    backgroundColor: '#100e0b',
  },
}

const arcade: LotoTheme = {
  id: 'arcade',
  name: 'Аркада',
  description: '8-битная аркада: тёмный зал, пиксельные шрифты, неоновые спрайты.',
  fontHref:
    'https://fonts.googleapis.com/css2?family=Handjet:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500;600&family=Press+Start+2P&display=swap',
  vars: {
    '--loto-font-body': "'IBM Plex Mono', ui-monospace, monospace",
    '--loto-font-display': "'Handjet', 'IBM Plex Mono', monospace",
    '--loto-font-digit': "'Press Start 2P', 'IBM Plex Mono', monospace",
    '--loto-font-mono': "'IBM Plex Mono', ui-monospace, monospace",

    '--loto-text': '#f2f2f2',
    '--loto-muted': '#8fa0c8',

    '--loto-panel-bg': '#0d1636',
    '--loto-panel-border': '#2b3f8c',
    '--loto-panel-shadow': '4px 4px 0 #000000',
    '--loto-inset-bg': '#050814',
    '--loto-inset-border': '#2b3f8c',
    '--loto-pill-bg': 'rgb(0 229 255 / 10%)',

    '--loto-accent': '#ffd400',
    '--loto-accent-soft': 'rgb(255 212 0 / 55%)',

    '--loto-action-bg': '#ffd400',
    '--loto-action-hover': '#ffe14d',
    '--loto-action-fg': '#000000',
    '--loto-start-bg': '#39ff14',
    '--loto-start-hover': '#62ff4d',
    '--loto-start-fg': '#000000',
    '--loto-roll-bg': '#00e5ff',
    '--loto-roll-hover': '#4deeff',
    '--loto-roll-fg': '#000000',
    '--loto-info-bg': '#ff3ea5',
    '--loto-info-hover': '#ff66b8',
    '--loto-info-border': '#ff3ea5',
    '--loto-info-fg': '#000000',
    '--loto-time-plus-bg': '#00e5ff',
    '--loto-time-plus-hover': '#4deeff',
    '--loto-time-plus-fg': '#000000',
    '--loto-time-half-bg': '#ffd400',
    '--loto-time-half-hover': '#ffe14d',
    '--loto-time-half-fg': '#000000',

    '--loto-timer-bg': '#050814',
    '--loto-timer-border': '#2b3f8c',
    '--loto-timer-fg': '#39ff14',
    '--loto-timer-danger-bg': '#2a0505',
    '--loto-timer-danger-border': '#ff3b30',
    '--loto-timer-danger-fg': '#ff3b30',

    '--loto-ball-bg': '#050814',
    '--loto-ball-border': '#00e5ff',
    '--loto-ball-fg': '#00e5ff',
    '--loto-ball-match-bg': '#39ff14',
    '--loto-ball-match-border': '#39ff14',
    '--loto-ball-match-fg': '#000000',
    '--loto-ball-match-shadow': '0 0 12px rgb(57 255 20 / 45%)',

    '--loto-warning-bg': '#2a2005',
    '--loto-warning-border': '#ffd400',
    '--loto-warning-fg': '#ffd400',
    '--loto-danger-bg': '#2a0505',
    '--loto-danger-border': '#ff3b30',
    '--loto-danger-fg': '#ff8a80',

    '--loto-ticket-fg': '#f2f2f2',
    '--loto-ticket-cell-bg': '#050814',
    '--loto-ticket-cell-border': '#2b3f8c',
    '--loto-ticket-cell-fg': '#f2f2f2',
    '--loto-ticket-match-bg': '#39ff14',
    '--loto-ticket-match-border': '#39ff14',
    '--loto-ticket-match-fg': '#000000',
    '--loto-ticket-last-bg': '#ff3ea5',
    '--loto-ticket-last-border': '#ff3ea5',
    '--loto-ticket-last-fg': '#000000',
    '--loto-ticket-win-bg': '#ffd400',
    '--loto-ticket-win-border': '#ffd400',
    '--loto-ticket-win-fg': '#000000',
    '--loto-badge-bg': '#ffd400',
    '--loto-badge-fg': '#000000',
    '--loto-trophy-bg': '#050814',
    '--loto-trophy-border': '#ffd400',
    '--loto-trophy-fg': '#ffd400',

    '--loto-winner-bg': '#050814',
    '--loto-winner-border': '#ffd400',
    '--loto-winner-ring': 'rgb(255 62 165 / 80%)',
    '--loto-winner-fg': '#f2f2f2',
    '--loto-winner-title': '#ffd400',
    '--loto-winner-emoji-display': 'none',

    '--loto-digit-bg': '#050814',
    '--loto-digit-border': '#2b3f8c',
    '--loto-digit-fg': '#ffd400',

    '--loto-logo-gradient': 'linear-gradient(90deg, #00e5ff, #ff3ea5, #ffd400)',
    '--loto-logo-glow': 'linear-gradient(90deg, #00e5ff, #ff3ea5)',
    '--loto-logo-badge-bg': '#e60012',
    '--loto-logo-badge-fg': '#ffffff',
    '--loto-logo-badge-shadow': '4px 4px 0 #000000',
    '--loto-logo-badge-radius': '0',
    '--loto-logo-badge-mark': '"1UP"',
    '--loto-logo-emoji-display': 'none',
    '--loto-logo-title-tracking': '0.02em',
    '--loto-logo-font-style': 'normal',
    '--loto-logo-dot-1': '#00e5ff',
    '--loto-logo-dot-2': '#ff3ea5',
    '--loto-logo-dot-3': '#ffd400',
  },
  ticketPalettes: [
    { bg: '#0d1636', border: '#00e5ff', shadow: '#000000', glow: '#00e5ff' },
    { bg: '#1a0b2e', border: '#ff3ea5', shadow: '#000000', glow: '#ff3ea5' },
    { bg: '#0f2410', border: '#39ff14', shadow: '#000000', glow: '#39ff14' },
    { bg: '#2a0b0b', border: '#ff3b30', shadow: '#000000', glow: '#ff3b30' },
    { bg: '#2a2005', border: '#ffd400', shadow: '#000000', glow: '#ffd400' },
  ],
  confettiColors: ['#00e5ff', '#ff3ea5', '#ffd400', '#39ff14', '#ff3b30', '#ffffff'],
  background: {
    hoverOpacity: 1,
    overlay: 'rgba(4, 8, 24, 0.62)',
    backgroundColor: '#050a1e',
  },
}

const anime: LotoTheme = {
  id: 'anime',
  name: 'Аниме',
  description: 'Аниме-опенинг: закатное небо, жирные контуры, скорость и блеск.',
  fontHref:
    'https://fonts.googleapis.com/css2?family=Rubik+Mono+One&family=Rubik:wght@400;500;600;700&display=swap',
  vars: {
    '--loto-font-body': "'Rubik', ui-sans-serif, sans-serif",
    '--loto-font-display': "'Rubik Mono One', 'Rubik', sans-serif",
    '--loto-font-digit': "'Rubik Mono One', 'Rubik', sans-serif",
    '--loto-font-mono': "'Rubik', ui-sans-serif, sans-serif",

    '--loto-text': '#fff4e0',
    '--loto-muted': '#c9b8e8',

    '--loto-panel-bg': '#241a4d',
    '--loto-panel-border': '#120d24',
    '--loto-panel-shadow': '5px 5px 0 #120d24',
    '--loto-inset-bg': '#171034',
    '--loto-inset-border': '#120d24',
    '--loto-pill-bg': 'rgb(255 244 224 / 8%)',

    '--loto-accent': '#ff4d8d',
    '--loto-accent-soft': 'rgb(255 77 141 / 55%)',

    '--loto-action-bg': '#ffd23f',
    '--loto-action-hover': '#ffe066',
    '--loto-action-fg': '#171034',
    '--loto-start-bg': '#35e0ff',
    '--loto-start-hover': '#7aecff',
    '--loto-start-fg': '#0f1a2b',
    '--loto-roll-bg': '#ff4d8d',
    '--loto-roll-hover': '#ff74a8',
    '--loto-roll-fg': '#171034',
    '--loto-info-bg': '#7b5cff',
    '--loto-info-hover': '#9277ff',
    '--loto-info-border': '#ff4d8d',
    '--loto-info-fg': '#fff4e0',
    '--loto-time-plus-bg': '#35e0ff',
    '--loto-time-plus-hover': '#7aecff',
    '--loto-time-plus-fg': '#0f1a2b',
    '--loto-time-half-bg': '#ff4d8d',
    '--loto-time-half-hover': '#ff74a8',
    '--loto-time-half-fg': '#171034',

    '--loto-timer-bg': '#171034',
    '--loto-timer-border': '#120d24',
    '--loto-timer-fg': '#35e0ff',
    '--loto-timer-danger-bg': '#2a0f1f',
    '--loto-timer-danger-border': '#ff5c5c',
    '--loto-timer-danger-fg': '#ff5c5c',

    '--loto-ball-bg': '#171034',
    '--loto-ball-border': '#fff4e0',
    '--loto-ball-fg': '#fff4e0',
    '--loto-ball-match-bg': '#ffd23f',
    '--loto-ball-match-border': '#120d24',
    '--loto-ball-match-fg': '#171034',
    '--loto-ball-match-shadow': '0 0 14px rgb(255 77 141 / 35%)',

    '--loto-warning-bg': '#2a1a06',
    '--loto-warning-border': '#ffd23f',
    '--loto-warning-fg': '#ffe6a3',
    '--loto-danger-bg': '#2a0a1a',
    '--loto-danger-border': '#ff5c5c',
    '--loto-danger-fg': '#ffb3c0',

    '--loto-ticket-fg': '#171034',
    '--loto-ticket-cell-bg': 'transparent',
    '--loto-ticket-cell-border': 'rgb(23 16 52 / 45%)',
    '--loto-ticket-cell-fg': '#171034',
    '--loto-ticket-match-bg': '#ff4d8d',
    '--loto-ticket-match-border': '#171034',
    '--loto-ticket-match-fg': '#171034',
    '--loto-ticket-last-bg': '#ffd23f',
    '--loto-ticket-last-border': '#171034',
    '--loto-ticket-last-fg': '#171034',
    '--loto-ticket-win-bg': '#35e0ff',
    '--loto-ticket-win-border': '#171034',
    '--loto-ticket-win-fg': '#0f1a2b',
    '--loto-badge-bg': '#171034',
    '--loto-badge-fg': '#ffd23f',
    '--loto-trophy-bg': '#ffd23f',
    '--loto-trophy-border': '#171034',
    '--loto-trophy-fg': '#171034',

    '--loto-winner-bg': '#fff4e0',
    '--loto-winner-border': '#171034',
    '--loto-winner-ring': 'rgb(255 77 141 / 60%)',
    '--loto-winner-fg': '#171034',
    '--loto-winner-title': '#ff4d8d',
    '--loto-winner-emoji-display': 'none',

    '--loto-digit-bg': '#171034',
    '--loto-digit-border': '#120d24',
    '--loto-digit-fg': '#ffd23f',

    '--loto-logo-gradient': 'linear-gradient(90deg, #ff4d8d, #7b5cff, #35e0ff)',
    '--loto-logo-glow': 'linear-gradient(90deg, #ff4d8d, #7b5cff)',
    '--loto-logo-badge-bg': '#ff4d8d',
    '--loto-logo-badge-fg': '#fff4e0',
    '--loto-logo-badge-shadow': '4px 4px 0 #120d24',
    '--loto-logo-badge-radius': '9999px',
    '--loto-logo-badge-mark': '"7"',
    '--loto-logo-emoji-display': 'none',
    '--loto-logo-title-tracking': '-0.02em',
    '--loto-logo-font-style': 'normal',
    '--loto-logo-dot-1': '#ff4d8d',
    '--loto-logo-dot-2': '#ffd23f',
    '--loto-logo-dot-3': '#35e0ff',
  },
  ticketPalettes: [
    { bg: '#fff4e0', border: '#ff4d8d', shadow: '#120d24', glow: '#ff4d8d' },
    { bg: '#fff4e0', border: '#35e0ff', shadow: '#120d24', glow: '#35e0ff' },
    { bg: '#fff4e0', border: '#ffd23f', shadow: '#120d24', glow: '#ffd23f' },
    { bg: '#ffeaf3', border: '#7b5cff', shadow: '#120d24', glow: '#7b5cff' },
    { bg: '#eafcff', border: '#171034', shadow: '#120d24', glow: '#35e0ff' },
  ],
  confettiColors: ['#ff4d8d', '#ffd23f', '#35e0ff', '#7b5cff', '#fff4e0'],
  background: {
    hoverOpacity: 1,
    overlay:
      'linear-gradient(180deg, rgba(27, 20, 64, 0.52), rgba(91, 42, 107, 0.46) 55%, rgba(224, 90, 79, 0.42)), repeating-linear-gradient(115deg, transparent 0 26px, rgba(255, 244, 224, 0.04) 26px 27px)',
    backgroundColor: '#1b1440',
  },
}

const blueprint: LotoTheme = {
  id: 'blueprint',
  name: 'Чертёж',
  description: 'Синий чертёж: миллиметровая сетка, тонкие линии, штампы и моноширинный текст.',
  fontHref:
    'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Jura:wght@400;600;700&display=swap',
  vars: {
    '--loto-font-body': "'IBM Plex Mono', ui-monospace, monospace",
    '--loto-font-display': "'Jura', 'IBM Plex Mono', monospace",
    '--loto-font-mono': "'IBM Plex Mono', ui-monospace, monospace",

    '--loto-text': '#e6f1ff',
    '--loto-muted': '#9db9dc',

    '--loto-panel-bg': '#0b2a5a',
    '--loto-panel-border': 'rgb(214 235 255 / 35%)',
    '--loto-panel-shadow': 'none',
    '--loto-inset-bg': '#071f45',
    '--loto-inset-border': 'rgb(214 235 255 / 28%)',
    '--loto-pill-bg': 'rgb(127 216 255 / 10%)',

    '--loto-accent': '#7fd8ff',
    '--loto-accent-soft': 'rgb(127 216 255 / 55%)',

    '--loto-action-bg': '#ffd166',
    '--loto-action-hover': '#ffe08a',
    '--loto-action-fg': '#082347',
    '--loto-start-bg': '#e6f1ff',
    '--loto-start-hover': '#ffffff',
    '--loto-start-fg': '#0a2a5e',
    '--loto-roll-bg': '#7fd8ff',
    '--loto-roll-hover': '#a6e6ff',
    '--loto-roll-fg': '#082347',
    '--loto-info-bg': '#0e3268',
    '--loto-info-hover': '#143f7d',
    '--loto-info-border': '#7fd8ff',
    '--loto-info-fg': '#bfeaff',
    '--loto-time-plus-bg': '#7fd8ff',
    '--loto-time-plus-hover': '#a6e6ff',
    '--loto-time-plus-fg': '#082347',
    '--loto-time-half-bg': '#e6f1ff',
    '--loto-time-half-hover': '#ffffff',
    '--loto-time-half-fg': '#0a2a5e',

    '--loto-timer-bg': '#071f45',
    '--loto-timer-border': 'rgb(214 235 255 / 30%)',
    '--loto-timer-fg': '#7fd8ff',
    '--loto-timer-danger-bg': '#2a0f0f',
    '--loto-timer-danger-border': '#ff7b72',
    '--loto-timer-danger-fg': '#ff7b72',

    '--loto-ball-bg': '#071f45',
    '--loto-ball-border': '#7fd8ff',
    '--loto-ball-fg': '#e6f1ff',
    '--loto-ball-match-bg': '#ffd166',
    '--loto-ball-match-border': '#ffd166',
    '--loto-ball-match-fg': '#082347',
    '--loto-ball-match-shadow': 'none',

    '--loto-warning-bg': '#2a2410',
    '--loto-warning-border': '#ffd166',
    '--loto-warning-fg': '#ffe6a3',
    '--loto-danger-bg': '#2a0f0f',
    '--loto-danger-border': '#ff7b72',
    '--loto-danger-fg': '#ffb3ad',

    '--loto-ticket-fg': '#eef6ff',
    '--loto-ticket-cell-bg': 'rgb(255 255 255 / 4%)',
    '--loto-ticket-cell-border': 'rgb(214 235 255 / 35%)',
    '--loto-ticket-cell-fg': '#eef6ff',
    '--loto-ticket-match-bg': '#7fd8ff',
    '--loto-ticket-match-border': '#7fd8ff',
    '--loto-ticket-match-fg': '#082347',
    '--loto-ticket-last-bg': '#ffd166',
    '--loto-ticket-last-border': '#ffd166',
    '--loto-ticket-last-fg': '#082347',
    '--loto-ticket-win-bg': '#e6f1ff',
    '--loto-ticket-win-border': '#e6f1ff',
    '--loto-ticket-win-fg': '#0a2a5e',
    '--loto-badge-bg': '#ffd166',
    '--loto-badge-fg': '#082347',
    '--loto-trophy-bg': '#071f45',
    '--loto-trophy-border': '#ffd166',
    '--loto-trophy-fg': '#ffd166',

    '--loto-winner-bg': '#0b2a5a',
    '--loto-winner-border': '#e6f1ff',
    '--loto-winner-ring': 'rgb(127 216 255 / 55%)',
    '--loto-winner-fg': '#eef6ff',
    '--loto-winner-title': '#7fd8ff',
    '--loto-winner-emoji-display': 'none',

    '--loto-digit-bg': '#071f45',
    '--loto-digit-border': 'rgb(214 235 255 / 30%)',
    '--loto-digit-fg': '#e6f1ff',

    '--loto-logo-gradient': 'linear-gradient(90deg, #e6f1ff, #7fd8ff)',
    '--loto-logo-glow': 'none',
    '--loto-logo-badge-bg': '#0e3268',
    '--loto-logo-badge-fg': '#7fd8ff',
    '--loto-logo-badge-shadow': '3px 3px 0 #03132d',
    '--loto-logo-badge-radius': '0',
    '--loto-logo-badge-mark': '"7"',
    '--loto-logo-emoji-display': 'none',
    '--loto-logo-title-tracking': '0.04em',
    '--loto-logo-font-style': 'normal',
    '--loto-logo-dot-1': '#7fd8ff',
    '--loto-logo-dot-2': '#e6f1ff',
    '--loto-logo-dot-3': '#ffd166',
  },
  ticketPalettes: [
    { bg: '#0b2a5a', border: '#7fd8ff', shadow: '#03132d', glow: '#7fd8ff' },
    { bg: '#0a2450', border: '#e6f1ff', shadow: '#03132d', glow: '#e6f1ff' },
    { bg: '#0d2f63', border: '#ffd166', shadow: '#03132d', glow: '#ffd166' },
    { bg: '#081f45', border: '#9db9dc', shadow: '#03132d', glow: '#9db9dc' },
    { bg: '#0e3268', border: '#7fd8ff', shadow: '#03132d', glow: '#7fd8ff' },
  ],
  confettiColors: ['#7fd8ff', '#e6f1ff', '#ffd166', '#0b2a5a', '#9db9dc'],
  background: {
    hoverOpacity: 1,
    overlay: 'rgba(4, 18, 44, 0.66)',
    backgroundColor: '#071d3f',
  },
}

export const LOTO_THEMES: LotoTheme[] = [neon, broadcast, arcade, blueprint, anime]

export const DEFAULT_LOTO_THEME_ID = neon.id

export function getLotoTheme(id: string | null | undefined): LotoTheme {
  return LOTO_THEMES.find((theme) => theme.id === id) ?? neon
}
