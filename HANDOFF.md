# HANDOFF — current progress

> Newest entry on top. Read before starting any task; add one section per
> finished piece of work. Never delete old sections.

## Loto super game contrast in light theme (11-29)

> Applied on `main` in `b073e99`; not pushed yet.

**Ruling / intent:** user reported «in koketka theme the super game field is
all white, its not possible to see cells, numbers, anything».

**Changes:**

- `SuperGameBox.svelte` — `.cell` now uses `--loto-inset-bg` /
  `--loto-panel-border`; `.cell-text` uses `--loto-text`; highlight uses
  `--loto-accent` instead of hardcoded translucent white/yellow. Cells and
  numbers are visible on cream (coquette) and still contrast on dark themes.
- `SuperGame.svelte` — guess circles get `loto-super-guess` and a hidden
  modifier; panel borders use the theme border token.
- `loto-theme.css` — `.loto-super-guess` border + `.loto-super-guess--hidden`
  background from theme tokens.

**Consequences:** the super game board is readable in every theme; status
colours (green/yellow/red guesses) remain as before, only the base cells and
hidden guesses are themed.

**Verification:**

- Temporary `/loto-preview` with a populated super game board in coquette:
  burgundy numbers/cells visible on cream; preview deleted.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** push/deploy on request.

## Loto theme dropdown styling (11-29)

> Applied on `main` in `111658a`; not pushed yet.

**Ruling / intent:** user asked to «add some styling for the theme selector,
its using default view on options list». The native `<select>` popup cannot
be themed, so it was replaced with a custom listbox.

**Changes:**

- `LotoThemeSwitcher.svelte` — trigger button with `aria-haspopup`/
  `aria-expanded`; custom `role=listbox` menu with per-theme colour swatches,
  current-theme checkmark and theme descriptions as tooltips. Closes on
  outside pointerdown or Escape; Escape returns focus to the trigger;
  selection persists via `lotoTheme.set()`.
- `loto-theme.css` — styled dropdown panel (theme panel bg/border, shadow,
  scroll cap) and option rows with hover/focus background and accent
  selected state. Menu radii follow each theme (square for arcade/blueprint,
  rounded for anime/coquette, 6px broadcast).

**Consequences:** the options list now matches the active theme instead of
the OS menu. The whole block is still one click target and keyboard-
accessible; no native select remains.

**Verification:**

- Headless Chromium screenshot of the open coquette menu: six options with
  swatches and the selected check.
- CDP interaction: clicked «Аркада» → theme switched, persisted, menu closed,
  label updated.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** push/deploy on request.

## Loto ticket hover + solid start (11-29)

> Applied on `main` in `d8373be`; not pushed yet.

**Ruling / intent:** user asked: «for the ticket buttons: ban and remove make
them also have styles of hover as other buttons» and «for the start loto
button remove transparency when game has no tickets yet».

**Changes:**

- `TicketPanel.svelte` — «Бан» and «Удалить билет» get
  `transition-all hover:scale-105 active:scale-95`, matching the timer/new-
  game/roll buttons.
- `loto/+page.svelte` — removed the explicit `disabled:opacity-30` from the
  start button.
- `loto-theme.css` — `.loto-start:disabled` shares the roll rule: opacity 1
  and a grayscale/brightness dim, so it stays solid but visibly inactive in
  every theme.

**Consequences:** chat actions now have the same hover/press feedback as
other loto actions; «Начать» remains readable while waiting for the first
ticket instead of turning transparent.

**Verification:**

- Headless screenshot: coquette start button is solid burgundy while
  disabled (no tickets).
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** push/deploy on request.

## Loto lazy backend game creation (11-29)

**Ruling / intent:** production had many `loto_games` rows with no draws and
no tickets. The user ruled: «it actually makes sense to create game when
first ticket comes in» — stop minting rows on page open/reset/rotation and
create the backend game lazily on the first persistable ticket. Also ruled
that this is **not** a user-facing changelog item: «remove changelog, this is
not for the end user details». No changelog entry was kept.

**Investigation:** prod `loto_games` at the time: 418 rows, 94 (22.5%)
empty. ~49 followed a finished/stale game (auto-rotation), ~28 were replaced
by a used game within 10 minutes (often seconds), ~9 had no previous game,
and the rest were manual resets while a recent game was active. Clusters like
3 creates in 6 seconds point at repeated New Game presses / multiple tabs
(no cross-tab coordination). Backend `createGame` only inserts and has three
client callers: initial `ensureGame`, dead-game rotation, and the manual
"Новая игра" button. No maintenance cleanup covered game rows.

**Changes:**

- `src/routes/loto/+page.svelte` — manual `startNewGame()` now only detaches
  and resets locally; no row is minted. `ensureGame()` creates a game only
  when `hasPersistableTicket()` (an owned-source ticket) is true, then
  flushes local draws/owned tickets and publishes. `ticketSaver` and
  `drawPusher` call `ensureGame()` when no `gameId` exists. Dead-game
  rotation (`rotateToNewGame`) normally drops the binding and resets
  locally; it creates a row only when pending owned offline drafts must be
  flushed. `syncLateProgress` re-pushes draws/tickets added during the attach
  window (idempotent). Removed the `newGamePending` busy state; the error
  banner remains for background create failures.
- `docs/loto.md`, `docs/flows.md`, `docs/decisions.md` — lazy attach,
  drop-only rotation, and no-row-on-new-game documented.
- `convex/maintenance.ts` — new `evictEmptyLotoGames` internal mutation:
  deletes games with no draws, no tickets (counter and real rows), no winner,
  older than 1h. Run manually; batched at 500/run (optional `olderThanMs` /
  `limit` args) so repeated runs drain a larger backlog.
- `convex/schema.ts` — `loto_games.by_created` index for the age-bounded
  cleanup scan.
- Deliberately **not** scheduled as a cron: the user wants to run it
  manually.
- No changelog entry: the user explicitly ruled this internal change is not
  end-user-facing.

**Consequences:**

- Opening `/loto`, pressing New Game, or auto-rotating a dead game no longer
  creates an empty row. A row exists only once there is a ticket from an
  owned channel to persist.
- Mixed-channel behavior is unchanged: unowned-source tickets stay
  local-only; if only unowned tickets exist, no row is created and draws
  stay local.
- A ticket that arrives before auth keeps the round local; when
  session/auth arrives, `ensureGame` creates the row and flushes it.
- Rare orphans (a create superseded by a reset, a timeout that later
  commits, or a create whose ticket flush fails) can be removed with the same
  manual maintenance run.
- The existing 94 empty prod rows can be removed by running
  `internal.maintenance.evictEmptyLotoGames` manually after the backend
  deploy.

**Verification:** `pnpm check` → 0 errors/0 warnings; `pnpm build` → passes;
backend strict typecheck (`tsc --ignoreConfig --noEmit --strict … convex/*.ts`)
→ clean; Prettier clean. No live backend/browser test, and prod data was not
modified.

**Pending:** frontend/lazy-attach change is committed and pushed in
`629cef4`. The cleanup changes are uncommitted on `main` on top of `629cef4`;
deploy the backend with `pnpm convex:deploy` (new schema index, no cron), then
run `internal.maintenance.evictEmptyLotoGames` manually with
`{"olderThanMs":0}` to clear the backlog. Exercise first-ticket attach on a
real channel (owned, unowned, and auth-late cases).

## Loto «Кокетка» theme (11-29)

> Applied on `main` in `e86f9a5`; logo centering follow-up `35f2a72`; not
> pushed yet.

**Ruling / intent:** user asked to «create one more theme in girly style».
Delivered as a sixth theme with a light cream/blush palette instead of
another dark skin.

**Changes:**

- `themes.ts` — `coquette`/«Кокетка»: `Playfair Display` headings + `Nunito`
  UI, cream/blush panels, burgundy ink, rose and gold accents, pearl-circle
  number cells, pill buttons, circular `7` logo badge; full-viewport blush
  gradient lives in the fixed BgPattern5 overlay.
- `loto-theme.css` — coquette structure: dotted cream panels with 20px
  radii and soft shadows, 2px rose borders, pill action buttons, circular
  balls/ticket cells, burgundy player names on cream tickets.
- `LotoLogo.svelte` — the badge mark (`::after`) is absolutely centered
  with `line-height: 1` and a per-theme optical shift token. Coquette sets
  `--loto-logo-badge-mark-shift: -7px` because Playfair's `7` sat ~7px low
  inside the circle; other themes measure within ±2.5px.
- `ChangelogDialog.svelte` — 1.46 now lists «Аниме», «Чертёж» и «Кокетка».

**Consequences:** six themes in the switcher: «Неон», «Прямой эфир»,
«Аркада», «Чертёж», «Аниме», «Кокетка»; default stays «Неон». The light
theme is readable because panels are opaque; the emoji collage shows through
the blush wash.

**Verification:**

- Headless Chromium screenshots of `/loto` and a temporary `/loto-preview`
  (three tickets, digits, balls, winner card) in coquette; preview deleted.
- Badge centering measured from screenshots: coquette glyph centre now
  matches the badge centre exactly (y 72 vs 72); anime/blueprint/arcade/
  broadcast sit within ±2.5px.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** push/deploy on request.

## Restore «Чертёж» theme (11-29)

> Applied on `main` in `70ba12d`; not pushed yet.

**Ruling / intent:** user noticed «wait where did chertezh theme gone? it was
there before». The blueprint direction had been replaced by «Аниме» in the
uncommitted working tree; it is now restored as a separate fifth theme.

**Changes:**

- `themes.ts` — `blueprint`/«Чертёж» theme object restored (Jura + IBM Plex
  Mono, blueprint blue, dashed panels, caption line colours) and registry
  set to `[neon, broadcast, arcade, blueprint, anime]`.
- `loto-theme.css` — blueprint block restored: millimetre grid on
  `.loto-app`, dashed panels, transparent scoreboard with inset line, square
  2px ticket/cell/slot corners, small hard shadows.
- `ChangelogDialog.svelte` — 1.46 now says «В лото добавлены темы «Аниме»
  и «Чертёж»».

**Consequences:** the switcher now lists five themes: «Неон», «Прямой
эфир», «Аркада», «Чертёж», «Аниме». The anime theme is unchanged (gradient
still lives in the fixed BgPattern overlay).

**Verification:**

- Runtime DOM check: select options are exactly the five names above;
  blueprint renders with grid/dashed panels.
- Headless Chromium screenshot of the blueprint rail.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** push/deploy on request.

## Loto «Аниме» theme (11-29)

> Applied on `main` in `9bd6298`; background lightened in `d95eabd`; full
> viewport wash in `679b76a`; not pushed yet.

**Ruling / intent:** after the arcade work the user asked to «come up with
one more theme idea», then redirected it: «make a new theme in anime style».
The unfinished blueprint direction was replaced before it was ever
committed, so this is the fourth shipped theme.

**Changes:**

- `themes.ts` — `anime`/«Аниме»: `Rubik Mono One` display + `Rubik` body,
  translucent sunset gradient over the emoji collage, speed lines, hot
  pink/cyan/yellow/lavender palette, cream sticker tickets with ink text,
  pink `7` sun logo badge, cream winner card. Google Fonts load only while
  active.
- `loto-theme.css` — anime structure: sunset gradient + diagonal speed
  lines on `.loto-app`, 2px ink borders, hard 4–6px shadows, halftone dots
  on panels/scoreboard, rounded sticker surfaces, Rubik 700 button labels,
  ink player names on cream tickets.
- Follow-up on request («the background in anime theme is shadowed too
  much»): BgPattern overlay `0.6` → `0.28`; the sunset gradient alphas
  dropped to `52/46/42%`, so the emoji collage reads through the wash.
- Follow-up («doesn't go on full page: it skips some part on top»): the
  sunset gradient + speed lines moved from `.loto-app` to the fixed
  BgPattern5 `overlay`, so the wash starts at the viewport edge and covers
  the nav/logo strip too.
- `ChangelogDialog.svelte` — 1.46 (2026-11-29): «В лото добавлена тема
  «Аниме»».

**Consequences:** the switcher lists «Неон», «Прямой эфир», «Аркада»,
«Аниме»; default stays «Неон». The anime gradient brightens the lower page
but panels are opaque, so text contrast is unaffected. No game logic
changed.

**Verification:**

- Headless Chromium screenshots of `/loto` and a temporary `/loto-preview`
  (three tickets, digits, balls, winner card) in anime; preview deleted.
- Background follow-up screenshot: emoji pattern clearly visible under the
  purple/sunset wash, with no untinted band at the top of the page.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** review of the direction; push/deploy on request.

## Loto «Аркада» theme (11-29)

> Applied on `main` in `0e6d41c` (the initial «Телетекст» base was
> `341c7b6`; button-label follow-up `6d09bdd`; roll/digit follow-up
> `2678e91`; digit-face fix `28f7ef2`; optical centering `393aa47`).
> Pushed to `origin/main` in `818d5bd`; deployment is separate.

**Ruling / intent:** user liked the «Прямой эфир» theme and asked to «think
of another one», then said: «new theme has a good base, but lets migrate it
to retro-game theme idea». The teletext skin was converted into an 8-bit
arcade theme instead of keeping it.

**Changes:**

- `themes.ts` — third theme is now `arcade`/«Аркада»: deep navy stage,
  `Handjet` pixel display font + `IBM Plex Mono` HUD body, neon
  cyan/magenta/yellow/green/red accents, dark player-card tickets with neon
  borders and bright number cells, logo badge `1UP`, faint emoji pattern
  behind a 62% navy overlay. Google Fonts load only while active.
- `loto-theme.css` — arcade structure: square corners, 2px panel borders,
  hard 4px black shadows, cyan scoreboard frame, chunky buttons, winner card
  with magenta ring, and a fixed CRT scanline/vignette overlay on
  `.loto-app::after`. Button labels use `IBM Plex Mono` 600 with +0.06em
  uppercase instead of `Handjet` (the pixel face was illegible at 14px);
  Handjet stays on the logo/scoreboard/winner title.
- `SlotDigit.svelte` — digits read `var(--loto-font-digit,
var(--loto-font-display))`; arcade sets `--loto-font-digit` to
  `Press Start 2P` (Silkscreen's `4` looked broken), while other themes keep
  their display font. Arcade slot cells are square too.
- `loto-theme.css` — `.loto-roll:disabled` keeps `opacity: 1` and dims with
  grayscale/brightness, so a rolling draw doesn't turn the button
  transparent in any theme. Arcade slot digits are 40px and shifted 1px
  down: Press Start 2P sat ~1px high and looked small at 36px in the
  64px boxes.
- `lotoTheme.svelte.ts` — legacy stored `teletext` migrates to `arcade`.
- `ChangelogDialog.svelte` — 1.45 (2026-11-29) now says «В лото добавлена
  тема «Аркада»».

**Consequences:** the switcher lists «Неон», «Прямой эфир», «Аркада»;
default stays «Неон». The scanline overlay is purely visual
(`pointer-events: none`), so interaction is unchanged. No game logic changed.

**Verification:**

- Headless Chromium screenshots of `/loto` and a temporary `/loto-preview`
  (four tickets, balls, winner card) in arcade; preview route deleted.
- Button-label follow-up: headless screenshot of the arcade rail shows
  crisp «НОВАЯ ИГРА» / «+1 МИН» / «+30 СЕК» / «НАЧАТЬ».
- Roll/digit follow-up: preview screenshot shows the disabled roll solid
  grey vs active cyan, and a clear Press Start 2P `4`/`7` in the scoreboard.
- Centering measured on a 10-digit strip: arcade glyph centres now sit at
  exactly the box centre (0.0px offset); neon measures +0.5px. Broadcast uses
  Oswald and was checked visually.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** deploy the frontend; user review of the direction.

## Merge chat connections + confirmation into one dialog (11-29)

**Ruling / intent:** user asked to «in frontend merge chat connections and
confirmation modals into one» with a single surface where «you can add/remove
chat channels there», «you see if connection is confirmed», and «you have a
button to confirm and instructions».

**Changes:**

- `src/lib/components/connections/ConnectionDialog.svelte` — became the one
  dialog. Keeps the local-list add/remove flow, mounts one headless
  `AuthChannel` per persisted connection, syncs `ChatMessagesStore` →
  `AuthStore`, and renders: per-channel `ConnectionEdit` rows, the shared
  confirm-code button (`+мой <code>`, copy + start polling), the
  `N из M` summary and the «Как это работает» instructions. The trigger now
  also reports auth state: red ring per unconfirmed icon plus
  «Подтверждено ✓» / «Нужно подтверждение». Auth state is fail-closed, same
  as `LotoStore.isChannelAuthed`. Accepts optional `authStore` (loto passes
  its own so backend gating and the dialog share one subscription set);
  every other page gets a private store, so confirmation is visible app-wide.
  Dialog body is capped at `max-h-[90dvh]` with scrolling.
- `src/lib/components/connections/ConnectionEdit.svelte` — optional
  `authStore` prop renders «Подтверждён» / «Не подтверждён» / «Проверка…»
  (or «—» for a not-yet-persisted edit) next to server/channel/delete.
- `src/lib/components/auth/AuthDialog.svelte` — deleted (contents merged
  into `ConnectionDialog`).
- `src/routes/loto/+page.svelte` — passes `authStore` to `ConnectionDialog`,
  drops the separate `AuthDialog` render and the now-redundant page-level
  connection→auth sync effect (the dialog owns it).
- `src/routes/rps/+page.svelte` — drops its private `AuthStore`, sync effect
  and `AuthDialog`; the single `ConnectionDialog` replaces both.
- `src/lib/components/auth/AuthChannel.svelte` — comment now points at the
  merged dialog.
- `docs/chat-and-auth.md` — both chat-polling and auth sections describe the
  merged dialog instead of two components.

**Consequences:** every page that already showed `ConnectionDialog` now also
shows confirmation state and confirm instructions; the separate
«Подтверди аккаунт…» button is gone. Adding/removing channels still persists
only on dialog close (unchanged), so a freshly added channel gets its badge
after reopening. Pages without a passed store now run the normal
`api.auth.check` bootstrap for each configured channel.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings.
- `pnpm exec prettier --check` on all touched files → clean.
- `pnpm build` → passes (`build/` written).
- Local backend (`pnpm local:up`, `pnpm local:push`) + headless Chromium at
  1440×900: home and loto screenshots show the merged trigger and dialog;
  dialog text contains rows with «Не подтверждён», «Подтверждение аккаунтов»,
  «Скопировать код подтверждения +мой wrmgj» and the instruction list; the
  generated code proves `AuthChannel` is mounted through the merged dialog.
- No automated tests exist.

**Pending:** deploy the frontend. Feature commit `730bab0` was pushed to
`origin/main`. Verification
used a gitignored local `.env.local` (`VITE_CONVEX_URL=http://127.0.0.1:3210`,
`PUBLIC_CONVEX_SITE_URL=http://127.0.0.1:3211`); the main worktree's cloud
env is untouched. The local Docker stack was already running and was left up.

## Changelog 1.44 + push (11-28)

**Ruling / intent:** user asked to «update change log and push».

**Changes:**

- `ChangelogDialog.svelte` — new 1.44 entry dated 2026-11-28 covering the
  loto theme system, «Неон»/«Прямой эфир», live switching + persistence,
  themed connection/settings triggers and the lightened broadcast
  background. Committed in `3fde68e`.
- Follow-up on request («just mention that themes were added, don't put all
  tech details there»): the four bullets were reduced to one user-facing
  line in `53c9d97`; technical details remain only in this log.

**Consequences:** next visit with the old `lastSeenVersion` opens the
«Что нового» dialog with the 1.44 entry.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- `git push origin main` succeeded: `d6e9dcc..3fde68e` (all accumulated
  theme commits, including this changelog).

**Pending:** deploy the frontend (`main` is pushed, deployment is separate).

## Lighten «Прямой эфир» background pattern (11-28)

> Applied directly on `main` in `a5ad8ab`.

**Ruling / intent:** user reported «in new theme the bg is too darkened, i
can't see bg emoji pattern».

**Changes:**

- `themes.ts` — broadcast `BgPattern5` overlay alpha `0.82` → `0.45`;
  `hoverOpacity` `0.35` → `1` (hover previously dimmed the tile further
  instead of revealing it); removed the unused `opacity` key.

**Consequences:** the emoji collage reads through the warm dark stage again
in «Прямой эфир»; panels remain opaque so text contrast is unchanged.
Hovering a tile now shows it at full opacity.

**Verification:**

- Headless Chromium screenshot of the broadcast page: pattern clearly
  visible behind the rail/panels.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- No automated tests exist.

**Pending:** deploy the frontend.

## Loto theme switch focus + typography (11-28)

> Applied directly on `main` in `2ffbe4f`.

**Ruling / intent:** user said «the theme selector gets too much of a
highlight when selected - remove that, also the font its using is weird type
or size, align it with other elements».

**Changes:**

- `loto-theme.css` — removed the 2px accent outline on `:focus-within`;
  keyboard focus now only changes the border to `--loto-accent-soft`.
  Typography switched from 10.4px mono uppercase to the body font at
  `0.875rem`, normal letter-spacing/weight, padding `0.5rem 0.75rem` so the
  row height matches «Настройки».

**Consequences:** no large ring after picking a theme; the row reads like
the rest of the rail. The invisible native select still covers the whole
block, so click behaviour is unchanged.

**Verification:**

- Computed styles after clicking: `font-size: 14px`, system body font,
  border switches to accent-soft, no visible outline.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean;
  headless screenshot of the rail.
- No automated tests exist.

**Pending:** deploy the frontend.

## Loto theme switch full-block target + rename (11-28)

> Applied directly on `main` in `e875ee7`.

**Ruling / intent:** user asked to «make the whole theme block clickable to
select theme, now its just a small select inside the block ez to missclick»
and to «find a better name for classic, because its not really classic».

**Changes:**

- `LotoThemeSwitcher.svelte` — the row now renders a visible label, theme
  name and chevron; the native `<select>` is transparent and stretched over
  the whole block (`position: absolute; inset: 0`). Clicking anywhere opens
  the OS theme list; keyboard focus is drawn on the block via
  `:focus-within`.
- `loto-theme.css` — switch row owns hover border/background, the displayed
  name ellipsizes, chevron is decorative; native select is invisible.
- `themes.ts` — default theme renamed `classic`/«Классика» →
  `neon`/«Неон» (dark hall + neon accents), id, description, registry and
  default id updated.
- `lotoTheme.svelte.ts` — `LEGACY_THEME_IDS` maps stored `classic` → `neon`
  and rewrites localStorage on read; storage events normalize too.
- `docs/loto.md` — theming section now names `neon`.

**Consequences:** the switch is one large target with the same native
dropdown behaviour; existing users with `classic` stored migrate silently to
`neon` (same look, new name). No visual style change to `neon` itself.

**Verification:**

- CDP check: `elementFromPoint` in the block returns the `select`; stored
  `classic` loads as `neon` and is rewritten; switching to «Прямой эфир»
  updates the label and `data-loto-theme` live.
- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- Headless screenshot shows «Неон» fully visible in the widened block.
- No automated tests exist.

**Pending:** deploy the frontend. Renaming a theme is one `name`/`id` pair
in `themes.ts` if «Неон» needs another pass.

## Loto theme switch placement and width (11-28)

> Applied directly on `main` in `c3ca900`.

**Ruling / intent:** user asked to «put the theme switch more down there,
closer to timer» and reported that «the theme name text seems to be cut».

**Changes:**

- `src/routes/loto/+page.svelte` — `<LotoThemeSwitcher />` moved from the
  top of the fixed rail (above «Подключение чатов») to between the
  settings/new-game row and the timer panel.
- `loto-theme.css` — the select no longer uses `max-width: 8.5rem`; it now
  flexes to the remaining rail width (`flex: 1; min-width: 0`), has explicit
  line-height/padding, and `text-overflow: ellipsis` for future long names.
  The «Тема» label is `flex: none`.

**Consequences:** the switch sits right above the timer, and «Прямой эфир»
is fully visible with the native arrow on the far right at the current rail
width. Longer theme names ellipsize instead of clipping.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- Headless Chromium screenshot of the broadcast rail shows the new order and
  the full theme name.
- No automated tests exist.

**Pending:** deploy the frontend.

## Loto action button consistency (11-28)

> Applied directly on `main` in `f0de291`.

**Ruling / intent:** user noticed the timer and «Новая игра» buttons share
one button style while «Настройки» and «Получить билет стримера» do not:
«timer buttons and new game use the same button type: rounding and hover,
but settings and get streamer ticket buttons don't do that, apply styles to
them too (color is fine)».

**Changes:**

- `src/routes/loto/+page.svelte` — left-rail «Новая игра» radius
  `rounded-lg` → `rounded-xl` (matches the timer keys); streamer ticket
  button gains `shadow-lg transition-all hover:scale-105 active:scale-95`.
- `LotoSettingsDialog.svelte` — trigger gets `rounded-xl` plus the same
  hover/active scale transition.
- Colors and typography untouched by request; settings stays
  `loto-panel--flat` so the earlier doubled-surface/shadow problem does not
  return.

**Consequences:** all four actions now share the same rounding and
hover/press motion; the streamer button keeps its cyan info palette, settings
keeps the flat panel palette next to the primary red button.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings; `pnpm build` passes; Prettier clean.
- Headless Chromium screenshot of the broadcast rail confirms matching
  radii/row alignment; hover motion is the same Tailwind utility pair already
  used by the timer/new-game buttons.
- No automated tests exist.

**Pending:** deploy the frontend.

## Loto theme follow-up: rail triggers (11-28)

> Applied directly on `main` in `3650fa0`.

**Ruling / intent:** after the theme merge the user reported «chat
connections is still using old style» and «settings button has some weird bg
thing becoming visible in extended view», then scoped the fix: «for chat
connections only update the trigger style, no need to do the whole modals».

**Changes:**

- `src/lib/components/connections/ConnectionDialog.svelte` — optional
  `triggerClass` prop (default `bg-card2`, so other pages are unchanged);
  applied to the trigger wrapper. Dialog contents untouched by request.
- `src/routes/loto/+page.svelte` — passes
  `triggerClass="loto-connection-trigger"`; removed the `.loto-panel`
  wrapper around `<LotoSettingsDialog />` (it produced a second panel
  surface behind the button).
- `LotoSettingsDialog.svelte` — trigger is now
  `loto-panel loto-panel--flat`, one surface, no offset panel shadow.
- `loto-theme.css` — `.loto-connection-trigger` themes only the inner
  trigger button with panel tokens; new `.loto-panel--flat` modifier.

**Consequences:**

- The connection trigger follows both themes and matches the rail panels;
  opening it still shows the app-wide dialog (deliberately unthemed).
- Settings is a single flat secondary button next to «Новая игра»; the
  doubled background/shadow is gone. AuthDialog trigger still uses the
  app-wide primary style (not in scope).

**Verification:**

- `pnpm check` → 0 errors, 0 warnings.
- `pnpm build` → passes.
- Prettier clean. Headless Chromium screenshots of the rail in `classic` and
  `broadcast`, plus the settings dialog open in `broadcast`: triggers match,
  no stray background, labels read on the themed dialog.
- No automated tests exist.

**Pending:** deploy the frontend.

## Loto themable styling + «Прямой эфир» skin (11-28)

> Branch `maximvl/design`, merged into `main` in `b5d1a95` (theme system
> commit `9f4d848`).

**Ruling / intent:** user approved the proposed funky direction («that looks
good, actually») but asked to «first make a theme system so that loto page
users could switch in real time the styling, so that I can add different
themes later, extract current style into a theme». The current look had to
become a theme with no visual regression; the redesign comes after.

**Changes:**

- `src/lib/components/loto/themes.ts` — new theme registry/type. A theme is
  a flat map of `--loto-*` custom properties plus structured bits CSS can't
  hold: per-username ticket palettes, confetti colors, optional `BgPattern5`
  overlay props, optional Google Fonts URL. `classic` reproduces the old
  look token-for-token and is the default; `broadcast` is the approved
  paper/ink/red/amber/cobalt skin. Adding a theme = one object.
- `src/lib/stores/lotoTheme.svelte.ts` — module-level `$state` active id,
  persisted in `localStorage` (`convex-app:loto-theme`), cross-tab storage
  listener, `applyLotoTheme()` writes/cleans tokens on `<html>` (portaled
  dialogs and fixed layers need them) and sets `data-loto-theme`. Only
  `--loto-*` names are touched, so other pages are unaffected.
- `src/lib/components/loto/loto-theme.css` — semantic classes (`.loto-panel`,
  `.loto-action`, `.loto-start`, `.loto-roll`, `.loto-info`, `.loto-timer-*`,
  `.loto-ball`, `.loto-banner-*`, `.loto-theme-switch`, `.loto-dialog`,
  `.loto-surface`) consuming the tokens. Broadcast-only structural tweaks
  (hard offset shadows, sharp radii, paper ticket texture) live under
  `[data-loto-theme='broadcast']`.
- `src/lib/components/loto/LotoThemeSwitcher.svelte` — select in the fixed
  left rail, switches live; renders only when >1 theme exists.
- `src/routes/loto/+page.svelte` — applies the theme immediately (avoids a
  first-frame flash) + reactive effect, conditional font `<link>`, themed
  `BgPattern5` props, `.loto-app` wrapper, switcher, and every hardcoded
  color/action class replaced with tokens. No game logic touched.
- `LotoTicket.svelte` — palette now comes from the active theme (hash modulo
  palette length); matched/last/winning cells use ticket tokens; platform
  name colours are overridden to ink on broadcast paper. Removed the dead
  commented palette blocks.
- `LotoLogo.svelte`, `LotoWinnerBanner.svelte`, `SlotDigit.svelte`,
  `PlatformTicketCounts.svelte`, `LotoWinners.svelte`, `TicketPanel.svelte`,
  `LotoSettingsDialog.svelte`, `supergame/{SuperGame,SuperGameBox,RewardItem}`
  — colors/gradients/confetti moved to tokens; markup unchanged. The logo
  badge can swap the 🎱 for a theme mark (`7` in broadcast) via tokens.
- `docs/loto.md` — new “Theming” section: registry, persistence, adding a
  theme.

**Consequences:**

- Users switch themes instantly from the left rail; choice survives reloads
  and syncs across tabs. Default is `classic`, so existing users see the old
  design until they switch.
- `broadcast` is a **skin only**: palette, typography (Oswald + IBM Plex
  Mono, loaded from Google Fonts only while selected), paper tickets, winner
  card. The proposal's layout (marquee scoreboard, ticker, control-desk rail)
  is not implemented yet.
- Theme tokens live on `<html>` only while the loto page is mounted and are
  removed on navigation. The global shell (Nav, non-loto dialogs) stays
  app-wide and unthemed on purpose.
- No backend/schema change.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings (after every edit round).
- `pnpm build` → passes; static adapter wrote `build/`.
- Prettier `--check` clean on every touched source file and `docs/loto.md`.
- Headless Chromium against `pnpm dev` (dummy `VITE_CONVEX_URL` needed in
  this worktree, no `.env.local`): screenshots of `/loto` in both themes;
  live switch via the select verified `data-loto-theme`, all tokens,
  `localStorage`, and zero console errors; tickets/balls/winner banner
  checked in both themes via a temporary `/loto-preview` route (deleted).
- No automated tests exist; nothing was run against a live backend.

**Pending:**

- Implement the full «Прямой эфир» layout as a theme/layout variant.
- Optionally theme the shared Nav per page if the global shell should follow.
- Deploy the frontend.

## Loto redesign proposal «Прямой эфир» (11-28)

**Ruling / intent:** user asked to «propose a new funky, interesting design
for loto page, something different from standard ai material». Delivered one
direction as an interactive HTML mockup with three states (registration /
draw / winner); no implementation until the user picks a direction.

**Changes:** none in the repo — proposal only. Concept: TV-lottery broadcast
meets print shop. Warm-black studio, cream paper, signal red + amber +
cobalt, Oswald / IBM Plex Mono / Golos Text; marquee scoreboard with bulbs,
left «control desk» rail, perforated ticket stubs, rubber-stamp winner,
scrolling ticker. Deliberately no purple gradients, glass/blur or emoji.
Mockup lives in the chat scratch dir, not versioned.

**Consequences:** loto page code untouched, nothing deployed. If approved,
the work would touch `src/routes/loto/+page.svelte`,
`src/lib/components/loto/LotoTicket.svelte`, `LotoLogo.svelte`,
`SlotDigit.svelte` and add scoped fonts/palette (not the global shadcn
tokens used by other pages).

**Verification:** mockup rendered in headless Chromium at 1300px wide for all
three states; tickets, ticker and responsive breakpoints checked, no
viewport-height sizing. No repo checks run because no repo files changed.

**Pending:** superseded by the theme-system entry above — direction approved,
`classic` + `broadcast` skins shipped; the full broadcast layout is still to
be implemented.

## Agent handoff rules (11-28)

**Ruling / intent:** user asked to create an agent markdown with handoff
rules similar to the neighbouring Aukus project. Placed in the main checkout
only, next to the existing `HANDOFF.md`.

**Changes:** `AGENTS.md` at the repo root — project layout, verification
commands (including the manual Convex typecheck and schema-push choreography),
environment notes, and the same read/write HANDOFF.md rules Aukus uses:
read first, one new top section per finished task, exact
Ruling/Changes/Consequences/Verification structure, `Pending` inside the
section, never delete old sections, verify listed commands are real.

**Consequences:** future sessions in the main checkout will read
`AGENTS.md` → `HANDOFF.md` before exploring code and must log their work
there. Secondary worktrees do not get the file until it is merged.

**Verification:** Prettier check clean. No code/build impact.

**Pending:** none — `AGENTS.md` committed in `df28201`. Existing secondary
worktrees (`fixes`, `auc-integration`) will not have it until they
merge/rebase onto main.

## Loto "Новая игра": instant local reset (11-28)

> Worktree `maximvl/fixes`, branch `maximvl/fixes`, based on `d9086de`;
> merged into `main` in `1617bcb` together with the ownership work below.

**Ruling / intent:** "Новая игра" must always respond to the click. Prod
reports showed the button could look dead: the entire reset was gated on the
Convex `createLotoGame` round-trip, clicks were dropped while `ensuringGame`
was true (initial attach, auto-rotation, or the sequential
`flushLocalProgress`), and failures were only logged. After a successful
create, the blocking "Загрузка игры…" gate could hold the page until the 10s
sync watchdog fired.

**Decisions:**

- Manual presses reset the board locally first, then attach a backend game in
  the background. A manual press is a clean slate: pre-existing local
  tickets/draws are dropped; tickets collected during the create gap are
  persisted into the new game afterwards.
- A `createGeneration` token supersedes older creates: a slow `ensureGame`
  or auto-rotation that resolves after a manual press does not publish its
  game id. It may leave an orphan `loto_games` row (never shown to the page).
- Manual presses no longer wait on or return early from `ensuringGame`.
- `createLotoGame` is wrapped in an 8s timeout
  (`LOTO_CREATE_GAME_TIMEOUT_MS`). On timeout/error the page stays in local
  mode and shows a dismissible error banner. Both "Новая игра" buttons show
  `Создаём игру…` and disable while the create is pending.
- Page-created games skip the blocking sync gate: they are known to start
  empty, so `publishGame` marks both subscriptions loaded. Restored games
  keep the 10s watchdog.
- Auto-rotation keeps create-before-reset and `preservePending`, so a failed
  rotation leaves the current board untouched. It also uses the timeout and
  generation guard.
- Merge integration with the ownership work: a manual press still leaves a
  zero-channel idle backend game alone when a session exists (no binding
  drop, no local reset), and both manual and auto-rotation only persist
  drafts whose source channel this session owns; unowned channels stay
  local-only.

**Changes:**

- `src/routes/loto/+page.svelte` — `startNewGame` (instant reset + background
  attach), `rotateToNewGame` (auto path), `publishGame`, `resetLocalRound`,
  `withTimeout`, `trackGameCreate`; generation token; `newGamePending` /
  `newGameError` state and banner; both new-game buttons wired to
  `startNewGame` with busy/disabled state.
- `src/lib/constants.ts` — `LOTO_CREATE_GAME_TIMEOUT_MS = 8 * 1000`.
- `docs/flows.md` — updated the new-game flow description.
- `src/lib/components/changelog/ChangelogDialog.svelte` — 1.43 entry; also
  wrapped the pre-existing long 1.42 line, so this file now passes Prettier.

**Consequences:**

- The board clears immediately even if Convex is slow or unreachable. A
  failed create leaves a playable local round with a visible error instead of
  a dead button.
- Fresh games no longer show the loader; if their subscriptions stall, the
  board simply stays local (no blocking state).
- `newGamePending` blocks `ensureGame` and auto-rotation while a manual attach
  is in flight; double clicks are ignored.
- Orphan `loto_games` rows are possible when a create is superseded or times
  out but later completes. They are never published and fit the existing
  keep-games-forever model.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings (on the branch and again on merged
  `main`).
- `pnpm build` → passes (static adapter writes `build/`; run on merged
  `main`).
- Prettier clean on all touched files.
- One merge conflict in `src/routes/loto/+page.svelte` (our new-game flow vs
  the ownership changes); resolved by keeping the ownership/idle-game rules
  and applying the optimistic reset on top.
- No live backend/two-tab runtime test; the repo still has no automated tests.

**Pending:**

- Deploy the frontend. No backend/schema change in this fix.
- Consider an automated test for the click path once a harness exists.

## Loto ownership boundary + live ticket reconciliation (11-28)

**Ruling / intent:** close the Loto parts of the frontend/backend audit
(`TODO.md` items 1, 3, 4): enforce channel ownership server-side, reject
empty sessions, and stop discarding authoritative ticket snapshots and
mutation results. Keep the product behaviour of mixed-channel games: every
connected chat should still be playable even when this browser only owns
some of its channels.

**Decisions:**

- **Game ownership ≠ channel ownership.** A `loto_games` row stays owned by
  `owner_session_id` (one browser may span several channels), but every
  channel-scoped write (ticket, ban, winning ticket) additionally requires a
  direct `user_auth` row for the ticket's source channel via
  `sessionOwnsStreamChannel`. This is deliberately stricter than the old
  "game owner can do anything" check and deliberately looser than "session
  must own every channel in the game".
- Unowned channels still participate, **frontend-only**: their tickets,
  bans, and wins live in the page for the current round and are never sent
  to Convex. Creating a backend game still needs at least one owned channel.
- Empty/whitespace session ids are rejected by `requireSessionId`; `""` is
  no longer a shared public authorization value on Loto paths.
- Channel keys are canonicalized (`platform/user_slug`, lowercase) before
  comparison and deduplicated before persisting in `createGame` /
  `setChannels`.
- Expected "cannot persist this ticket" cases return
  `{ persisted: false, reason }` instead of throwing: `no_channels`,
  `source_not_in_game`, `unowned_source`. Real authorization failures still
  throw (the client should not treat them as a normal local-only case).
- A zero-channel backend game is an **idle** game, not a broken one: draws,
  winner, and finish are ignored with `reason: 'no_channels'`; the page does
  not drop the binding or reset locally while a session still exists.
- The ticket subscription is now authoritative. The store applies every
  backend snapshot and keeps only unconfirmed local rows on top (pending
  temp ids), replacing the old "first payload per game only" behaviour.
  **This supersedes ADR 1 in `docs/decisions.md`; the ADR has not been
  rewritten yet.**
- Winner clearing is conservative: a tab never reports `null` merely because
  it loaded before tickets/winner arrived, and never reports a pending or
  unowned-source winner. Only the tab that reported a winner may clear it.
- Delete/ban buttons remain locally usable for unowned-source tickets; the
  page skips the backend call for them, so moderation is local-only. A
  streamer ticket for an unowned main channel falls back to a local ticket.

**Changes:**

- `convex/authLib.ts` — new `requireSessionId`, `canonicalStreamChannel`,
  and `sessionOwnsStreamChannel` (direct `user_auth` lookup for the exact
  canonical channel).
- `convex/loto.ts` — all mutations validate the session; `createGame` and
  `setChannels` canonicalize/dedupe; `createGame` requires ≥1 owned channel;
  `addTicket` requires the source to be in the game **and** owned;
  `addStreamerTicket` checks the main channel and returns a persisted
  result; `removeTicket` / `setWinner` check the ticket source; zero-channel
  games no-op for draws/winner/finish; ticket mutations return
  `{ persisted, reason }`.
- `convex/lotoBans.ts` — session validation plus ticket-source ownership
  before creating/updating a ban; stores the trimmed session id.
- `convex/lotoWinners.ts` — `requireAuth` reuses
  `sessionOwnsStreamChannel` (parse/ownership failures read as not
  authenticated).
- `convex/schema.ts` — comment documents the split between game ownership
  and per-source channel ownership.
- `src/lib/api/lotoTickets.ts` — shared `LotoTicketMutationResult` type;
  zero-channel ignored responses typed for draw/winner/finish.
- `src/lib/components/loto/LotoTicketsSync.svelte` — removed `syncedFor`;
  every backend payload is applied through `setRemoteTickets`.
- `src/lib/stores/lotoStore.svelte.ts` — `ticketRemover` / `banSaver` now
  receive the ticket (source ownership); winner reporting skips pending and
  unowned-source winners and only clears a previously reported winner.
- `src/routes/loto/+page.svelte` — new `isChannelOwned` /
  `canGenerateStreamerTicket`; backend mode needs any owned channel; an
  existing game may sync channels while idle; creation still needs an owned
  channel; flush/preserve filters unowned tickets; streamer-ticket local
  fallback; `lastSyncedChannels` uses `null` as the "never synced" sentinel;
  owner gating on delete/ban/winner savers.

**Consequences:**

- A session can no longer create a game for a channel it does not own, add
  tickets/delete/ban/set a winner for another source channel, or use an
  empty session on these mutations.
- Mixed-channel games work: owned channels persist and reconcile across
  tabs/refresh; unowned channels play locally for the round and disappear on
  refresh (by design).
- Two tabs now see each other's persisted ticket adds/replacements/deletes.
  A ticket created in this tab stays visible until its mutation response
  (or the matching backend echo) replaces the temporary row.
- `setChannels` still authorizes only the game owner, not ownership of every
  added channel. That is intentional for multi-channel management, but it
  means a game owner can attach an unowned channel; they still cannot
  persist tickets or bans for it.
- `addTicket` still trusts the caller-supplied `owner_id` / `owner_name` for
  viewers when the caller owns the source channel. Viewer-vs-owner identity
  scopes (audit item 2) remain open.

**Verification:**

- `pnpm check` → 0 errors, 0 warnings.
- Strict backend typecheck:
  `pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target esnext --module esnext --moduleResolution bundler --lib esnext,dom convex/*.ts`
  → exit 0.
- `git diff --check` → clean.
- Prettier clean on all touched files except
  `src/lib/stores/lotoStore.svelte.ts`, which has pre-existing wrapping
  diffs already listed in `TODO.md`; not introduced by this change.
- No live Convex/local-backend or two-tab runtime test was run, and the repo
  still has no automated tests.

**Pending:**

- Deploy backend + frontend.
- Update docs to match the new behaviour: `docs/decisions.md` ADR 1
  ("first subscription payload only"), `docs/loto.md` State & sync, and the
  ownership sentence in `docs/chat-and-auth.md`.
- Tick/close audit items 1, 3, 4 in `TODO.md` and note what remains of item 2. `TODO.md` is currently untracked.
- Add regression tests for unauthorized create/write/ban/winner and two-tab
  ticket reconciliation (audit item 1 asks for them explicitly).
- Decide whether `setChannels` should also require ownership of added
  channels, or keep game-owner-only management.
- Optionally run `pnpm local:up` + `pnpm local:push` and exercise owned vs
  unowned channels in two tabs before deploying.
- Work is uncommitted: 9 modified files plus untracked `TODO.md` and this
  `HANDOFF.md`.

## Project baseline (record once, keep at the bottom)

- **Stack:** SvelteKit 2 / Svelte 5 (`ssr = false`, `adapter-static` → `build/`),
  Tailwind 4, Convex backend, `convex-svelte` for subscriptions, TanStack
  Query only for the external chats API.
- **Commands:** `pnpm dev` (Vite), `pnpm build` (static build), `pnpm check`
  (svelte-check, does **not** include `convex/*.ts`), `pnpm lint`
  (prettier + eslint; currently fails because no `eslint.config.*` exists),
  `pnpm format` (prettier write).
- **Backend:** `pnpm convex:dev` / `pnpm convex:deploy`; self-hosted local
  stack via `pnpm local:up`, `pnpm local:push`, `pnpm local:web`,
  `pnpm local:down`, `pnpm local:reset` (see `package.json` and `docs/README.md`).
- **Backend typecheck (manual, no script):**
  `pnpm exec tsc --ignoreConfig --noEmit --strict --skipLibCheck --target esnext --module esnext --moduleResolution bundler --lib esnext,dom convex/*.ts`.
- **Env quirks:** `.env.local` = dev Convex URLs for `vite dev`;
  `.env.production` = prod URL for `pnpm build`; `local/` holds the Docker
  Convex setup and generated keys. `build/`, `.svelte-kit/`, `*.sqlite3` are
  ignored.
- **Known lint debt:** no ESLint config; Prettier failures in
  `src/lib/components/changelog/ChangelogDialog.svelte` and
  `src/lib/stores/lotoStore.svelte.ts`.
- **Recurring choreography:** after a Convex schema change push to the
  target deployment (`pnpm convex:dev` / `local:push`) before testing the
  frontend; local reset wipes the local backend volume and keys.
