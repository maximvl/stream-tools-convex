# HANDOFF — current progress

> Newest entry on top. Read before starting any task; add one section per
> finished piece of work. Never delete old sections.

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
- Tick/close audit items 1, 3, 4 in `TODO.md` and note what remains of item
  2. `TODO.md` is currently untracked.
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
