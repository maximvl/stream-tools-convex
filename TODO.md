# Frontend/Backend Sync Audit TODO

Static audit completed on 2026-11-28. No application source files were changed.
“Confirmed” means the problematic code path exists; it does not necessarily mean it was reproduced live.

## Architecture summary

- Convex live queries sync auth, Loto game/draws/bans, RPS tournaments, and winner history.
- Imperative Convex mutations/actions persist Loto tickets/draws/winners, RPS registrations/moves, and auth proofs.
- The external EventLab chat API is polled by the frontend; the backend also scans it for auth confirmation.
- Vote, turnir, word, and hex games are intentionally frontend-only.
- Browser state uses one global `localStorage` session plus `LocalStore`. There is no durable mutation outbox or cross-tab store synchronization.

## P0 — Critical

### [ ] 1. Enforce Loto ownership and channel authorization server-side

- [ ] `createGame` must verify the session against owned channels before creating a game.
- [ ] Validate every supplied channel, not just one.
- [ ] Apply the same authorization to `setChannels`, ticket writes/removals, draws, winner updates, and bans.
- [ ] Bind games to stable channel identity rather than a caller-supplied `owner_session_id`.
- [ ] Add regression tests proving an unauthenticated session cannot create or mutate another channel's game.

**Evidence:** `convex/loto.ts:34-49`, `convex/loto.ts:72-80`, `convex/loto.ts:193-208`, `convex/loto.ts:291-321`, `convex/lotoBans.ts:23-69`

**Current impact:** A caller can choose any session string, create a game for another channel, add fake tickets, and create seven-day channel-wide bans.

### [ ] 2. Separate viewer identity from stream-channel ownership

- [ ] Introduce separate auth scopes for “viewer identity proof” and “channel owner”.
- [ ] Stop treating every RPS viewer proof as channel ownership.
- [ ] Ensure owner gates reject viewer-only identity rows.
- [ ] Use immutable platform user/channel IDs instead of display names for ownership.
- [ ] Define explicit behavior when two browsers authenticate the same identity.

**Evidence:** `convex/rpsAuth.ts:77-104`, `convex/authLib.ts:52-75`, `convex/authLib.ts:125-159`, `convex/auth.ts:145-166`

**Current impact:** A viewer proof can satisfy owner checks, and concurrent authentication is last-writer-wins, allowing session/ownership rebinding.

### [ ] 3. Reject empty and malformed session IDs everywhere

- [ ] Add a shared session validator and require a non-empty, well-formed ID.
- [ ] Apply it to auth, Loto, RPS, winner history, and frontend logs.
- [ ] Disable session-dependent frontend queries until a real session exists.
- [ ] Clean up any existing rows authenticated under an empty session.

**Evidence:** `convex/rpsAuth.ts:22-24`, `convex/rpsMatches.ts:93-99`, `convex/auth.ts:46-60`, `src/lib/components/rps/ViewerPanel.svelte:49-67`

**Current impact:** `""` is accepted as a known, publicly shared authorization value.

### [ ] 4. Stop discarding Loto ticket updates and mutation results

- [ ] Apply every authoritative ticket subscription payload, not only the first per game.
- [ ] Immediately replace temporary ticket IDs with IDs returned by `addTicket`/`addStreamerTicket`.
- [ ] Reconcile by stable ID/version, not only `(owner_id, type)`.
- [ ] Handle backend deletions and bans as tombstones.
- [ ] Keep visual ordering separate from authoritative state if animation stability is the concern.
- [ ] Test two tabs adding, replacing, deleting, and banning the same ticket.

**Evidence:** `src/lib/components/loto/LotoTicketsSync.svelte:25-43`, `src/routes/loto/+page.svelte:86-90`, `src/lib/stores/lotoStore.svelte.ts:254-286`, `src/lib/stores/lotoStore.svelte.ts:553-621`

**Current impact:** Optimistic tickets remain temporary forever; other tabs' ticket changes are invisible; delete/ban/winner reporting skip the backend.

### [ ] 5. Add durable mutation recovery and flush-on-reconnect

- [ ] Add a versioned durable outbox for tickets, draws, winner changes, bans, deletions, and game creation.
- [ ] Retry on reconnect, auth restoration, and page visibility/focus.
- [ ] Use idempotency keys and server revisions to prevent duplicate application.
- [ ] Flush pending work when backend mode returns for an already-bound game.
- [ ] Clear pending state only after confirmed success.
- [ ] Do not clear pending drafts after `Promise.allSettled` failures.

**Evidence:** `src/routes/loto/+page.svelte:78-105`, `src/routes/loto/+page.svelte:169-229`, `src/routes/loto/+page.svelte:367-395`, `src/lib/stores/lotoStore.svelte.ts:418-434`

**Current impact:** Failed/offline writes are permanently lost or reappear after reload; winner acknowledgements can advance before success.

## P1 — High

### [ ] 6. Centralize reactive session state and coordinate it across tabs

- [ ] Create one shared reactive session store that listens to both the custom event and native `storage`.
- [ ] Use it in auth, Loto, and RPS instead of one-time `getSessionId()` reads.
- [ ] Coordinate session minting across tabs with `navigator.locks` or an equivalent leader protocol.
- [ ] Re-check storage before persisting a minted session.
- [ ] Reset dependent queries, auth state, and mutation generations when the session changes.
- [ ] Scope persisted Loto game bindings by deployment and owner session/identity.
- [ ] Validate ownership before restoring a stored game ID.

**Evidence:** `src/lib/session.ts:65-86`, `src/lib/stores/localStore.svelte.ts:25-46`, `src/routes/rps/[channel]/+page.svelte:17-37`, `src/lib/components/auth/AuthChannel.svelte:27-32`, `src/routes/loto/+page.svelte:71-77`

**Current impact:** Two tabs can mint competing sessions, overwrite the shared game ID, or keep using an obsolete identity. A new session may restore a game it does not own.

### [ ] 7. Make Loto game state, rules, and winner authoritative

- [ ] Persist game phase, immutable rule configuration, and a state version in Convex.
- [ ] Validate the winner server-side or use compare-and-set tied to the expected draw/version.
- [ ] Do not send `null` merely because one tab lacks the winning ticket.
- [ ] Prevent stale tabs from replacing a newer winner.
- [ ] Synchronize start/play/finish state across tabs.
- [ ] Ensure changing local settings cannot reinterpret an existing backend game.

**Evidence:** `src/lib/stores/lotoStore.svelte.ts:641-677`, `src/lib/stores/lotoStore.svelte.ts:834-836`, `convex/loto.ts:312-330`, `src/lib/components/loto/LotoGameSync.svelte:45-50`

**Current impact:** Tabs can derive different winners, clear each other's winner, or allow tickets under different rules.

### [ ] 8. Replace the global chat `newMessages` slot with a real queue

- [ ] Use sequenced per-channel batches with explicit consumer acknowledgement or per-feature cursors.
- [ ] Do not overwrite a pending batch when another channel poll settles.
- [ ] Never replay the previous poll when a component mounts.
- [ ] Clear or advance only consumed events.
- [ ] Namespace deduplication by source: `(server, channel, message.id)`.
- [ ] Namespace users by platform and immutable user ID.
- [ ] Add a bounded history buffer with durable per-feature cursors.

**Evidence:** `src/lib/stores/chatMessagesStore.svelte.ts:72-74`, `src/lib/stores/chatMessagesStore.svelte.ts:123-135`

**Current impact:** Votes, registrations, and game joins can be lost, replayed after navigation, or merged across platforms with colliding IDs.

### [ ] 9. Prevent local games from consuming pre-round chat history

- [ ] Capture a round-start timestamp or message cursor for word and hex games.
- [ ] Process only messages after that cursor.
- [ ] Do not rescan global history after resetting a round.
- [ ] Ensure a word set after chat history already contains it does not produce an instant winner.
- [ ] Ensure old `+игра` commands do not register players in a new hex game.

**Evidence:** `src/routes/word/+page.svelte:14-26`, `src/routes/game/+page.svelte:159-227`

**Current impact:** Old chat messages become new winners/registrations.

### [ ] 10. Scope RPS onboarding and ownership state to the current tournament/session

- [ ] Reset `code`, `codeRequested`, `autoJoinTried`, proofs, errors, and in-flight flags when `tournamentId`/session changes.
- [ ] Cancel or generation-guard stale confirm/join/session-mint work.
- [ ] Render viewer onboarding only after ownership has definitively resolved to “not owner”.
- [ ] Represent ownership as loading/owned/viewer/error rather than `data ?? []`.
- [ ] Add bounded retry and visible error state for RPS session minting.

**Evidence:** `src/lib/components/rps/ViewerPanel.svelte:33-200`, `src/routes/rps/[channel]/+page.svelte:26-66`, `src/lib/rps.ts:20-25`

**Current impact:** Navigating between tournaments can show the old code, skip auto-join, or apply an old request to the new tournament. A streamer can briefly enter viewer onboarding.

### [ ] 11. Fix RPS multi-entry match projection and move semantics

- [ ] Return one match projection per owned participant, including explicit `participant_id`/`my_side`.
- [ ] Or prevent entries from the same session/identity from being paired.
- [ ] Make submitted moves immutable once set.
- [ ] Return success for an identical retry.
- [ ] Reject a different move after the first submission.
- [ ] Add a synchronous submission guard in the UI and an idempotency token.
- [ ] Base authoritative deadline checks on server time; correct for clock skew in the UI.

**Evidence:** `convex/rpsMatches.ts:93-123`, `convex/rpsMatches.ts:323-365`, `src/lib/components/rps/ViewerPanel.svelte:76-103`, `src/lib/components/rps/MoveBoard.svelte:41-70`

**Current impact:** Multi-entry sessions can lose one board and be eliminated without playing. Two tabs/retries can change a committed move or report an error after success.

## P2 — Medium

### [ ] 12. Correct chat reconnect and transport error handling

- [ ] Check `res.ok` in `chatConnect`.
- [ ] Validate response schemas before ingestion.
- [ ] Prioritize current request errors over cached data when setting connection status.
- [ ] Add request and overall timeouts with `AbortSignal`.
- [ ] Ensure malformed payloads increment the reconnect/error streak.
- [ ] Advance the polling cursor using the maximum timestamp, not the last array element.
- [ ] Validate/sort messages deterministically.

**Evidence:** `src/lib/api.ts:119-157`, `src/lib/components/connections/ChatChannelSync.svelte:36-79`, `convex/chatService.ts:63-87`

**Current impact:** Failed reconnects can appear connected, retry too quickly, or never advance the failure streak.

### [ ] 13. Add ordering and idempotency to writes

- [ ] Add server revisions/`updated_at` checks for Loto ticket upserts.
- [ ] Reject older ticket writes instead of blindly applying them.
- [ ] Make winner-history creation idempotent by `(game_id, ticket_id)` or operation ID.
- [ ] Key pending winner updates by winner ID plus game/channel, not username alone.
- [ ] Add an idempotency key to RPS tournament creation.
- [ ] Prevent duplicate active tournaments per owner or make selection deterministic.
- [ ] Route RPS links by tournament ID or full platform/channel identity rather than bare slug.

**Evidence:** `convex/loto.ts:193-268`, `convex/lotoWinners.ts:49-76`, `src/lib/stores/lotoStore.svelte.ts:391-411`, `src/lib/stores/lotoStore.svelte.ts:461-476`, `convex/rps.ts:14-29`, `convex/rps.ts:118-160`

**Current impact:** Older writes can overwrite newer ones, winner history can duplicate or update the wrong row, and retried tournament creation can split participants across tournaments.

### [ ] 14. Canonicalize channel and user identity

- [ ] Normalize server/channel at ingestion and remove duplicates.
- [ ] Use the same canonical key for connections, auth, Loto auth lookup, and winner history.
- [ ] Namespace message/user/vote/ticket IDs by platform (and channel where appropriate).
- [ ] Replace display-name-based ownership with stable platform IDs.
- [ ] Add a migration/repair pass for existing mixed-case and duplicate rows.

**Evidence:** `src/lib/stores/chatMessagesStore.svelte.ts:15-31`, `src/routes/loto/+page.svelte:107-145`, `convex/userIdentity.ts:5-17`, `convex/auth.ts:145-166`

**Current impact:** Mixed-case channels can authenticate but never enable backend mode; platform ID collisions can merge distinct users or drop messages.

### [ ] 15. Handle expiry and cancel outstanding polling work

- [ ] Store and display auth/RPS code expiry.
- [ ] Provide explicit code regeneration after expiry.
- [ ] Request a viewer code whenever uncovered chats exist, regardless of existing auth.
- [ ] Keep one cancellable confirmation loop per connection/session.
- [ ] Cancel timers and ignore stale results on session change or unmount.
- [ ] Sequence RPS chat-profile polling so an older response cannot overwrite a newer one.
- [ ] Select freshest profiles by timestamp and platform-aware identity.

**Evidence:** `src/lib/components/auth/AuthChannel.svelte:48-108`, `src/lib/stores/authStore.svelte.ts:38-74`, `src/lib/components/rps/ViewerPanel.svelte:130-155`, `src/lib/components/rps/RpsChatProvider.svelte:23-41`, `src/lib/rpsChat.ts:29-35`

**Current impact:** Expired codes remain displayed, confirmation loops overlap, and stale async results can overwrite newer state.

### [ ] 16. Fix remaining Loto consistency edges

- [ ] Clear `winner_ticket_id` atomically when the winning ticket is deleted, banned, or evicted.
- [ ] Enforce unique, in-range ticket numbers and ticket size server-side.
- [ ] Make configured `max_number`/ticket-size behavior consistent with server validation.
- [ ] Discard old streamer-ticket responses when the active game changes.
- [ ] Repair legacy `tickets_amount` counters.
- [ ] Do not rotate an actively resumed game solely because of an old `finished_at`.
- [ ] Use server `_creationTime` or strict skew validation for ticket TTL.
- [ ] Replace unbounded cleanup queries with cursor-based batches.
- [ ] Remove or protect the public auth backfill mutation.

**Evidence:** `convex/loto.ts:96-105`, `convex/loto.ts:212-215`, `convex/loto.ts:312-347`, `convex/lotoBans.ts:23-69`, `convex/maintenance.ts:4-44`, `convex/migrateTemp.ts:18-22`, `src/routes/loto/+page.svelte:430-460`

**Current impact:** Dangling winner pointers, false winners from duplicate numbers, stale tickets inserted into a new game, incorrect counters, and potentially expensive cleanup/migrations.

### [ ] 17. Fix turnir local-state edge cases

- [ ] Replace array-length-derived item IDs with a monotonic counter or UUIDs.
- [ ] Handle an exhausted one-time round pool with an explicit fallback.
- [ ] Consume round completion once via an expected `roundId`.
- [ ] Make `protectItem`/`skipRound` idempotent per round.
- [ ] Handle one-candidate and deal-return victory states correctly.
- [ ] Implement per-platform subscriber predicates.
- [ ] Order votes by message timestamp/ID rather than arrival order.

**Evidence:** `src/lib/stores/turnirStore.svelte.ts:158-197`, `src/lib/stores/turnirStore.svelte.ts:237-384`, `src/lib/stores/turnirVoting.svelte.ts:17-52`

**Current impact:** Duplicate keyed items, stalled/advanced rounds, incorrect winners, and merged voters.

### [ ] 18. Scope, persist, and reconcile VK reward state

- [ ] Remove reward entries for disconnected channels or empty results.
- [ ] Reconcile the full active-channel set instead of only adding results.
- [ ] Prune stale persisted reward configuration.
- [ ] Map query results by channel key rather than array position.

**Evidence:** `src/routes/loto/+page.svelte:477-503`, `src/lib/components/loto/LotoSettingsDialog.svelte:219-246`

**Current impact:** Removed VK channels can remain in reward configuration and display stale data.

## Validation and tooling

- [x] `pnpm check` passes.
- [x] Production build passes and embeds the configured Convex URL.
- [x] Separate strict TypeScript check of all `convex/*.ts` passes.
- [ ] Add automated tests. No test suite exists.
- [ ] Add CI for frontend typecheck/build and backend typecheck.
- [ ] Include `convex/**/*.ts` in a dedicated backend check script; the current `pnpm check` does not cover it.
- [ ] Restore a usable ESLint configuration; `pnpm lint` currently fails because no `eslint.config.*` exists.
- [ ] Resolve existing Prettier failures in `src/lib/components/changelog/ChangelogDialog.svelte` and `src/lib/stores/lotoStore.svelte.ts`.
- [ ] Add integration tests with real chat transport where possible. Development currently mocks all external chat/VK APIs via `src/lib/api.ts:11`.

### Suggested concurrency/integration tests

- [ ] Two Loto tabs adding, replacing, deleting, banning, and rolling concurrently.
- [ ] Lost mutation response followed by a retry: exactly-once ticket/draw/winner result.
- [ ] Backend unavailable during play, then restored with an existing game.
- [ ] Two tabs minting a session simultaneously.
- [ ] Session replacement while auth/RPS subscriptions are active.
- [ ] Two chat channels settling in one reactive batch.
- [ ] Old chat messages after navigating into a new word/hex round.
- [ ] RPS simultaneous moves at the deadline.
- [ ] RPS same-session entries paired together.
- [ ] RPS navigation between two tournaments without remounting the page.
- [ ] Duplicate RPS tournament creation after a lost response.

## Recommended order

1. Close the authorization/identity boundary (items 1-3).
2. Centralize session state and canonical identity (items 6, 14).
3. Repair Loto ticket reconciliation, outbox, and authoritative state (items 4, 7, 16).
4. Replace chat event delivery (items 8-9, 12).
5. Fix RPS lifecycle and moves (items 10-11, 13).
6. Address expiry/cancellation and turnir edges (items 15, 17-18).
7. Add CI and concurrency coverage.
