# LookForMe E2E Implementation Spec and Execution Plan

Status: In Progress (living document)  
Last Updated: 2026-02-06  
Owner: Codex + Jesse  
Primary Scope: End-to-end production implementation for the 8 core user flows

## 1. Purpose
This document is the source of truth for implementing and validating true production end-to-end behavior in LookForMe.

It is intentionally execution-oriented: every phase has explicit tasks, success criteria, and validation gates. This file should be updated as work progresses.

## 2. Core Flows In Scope
1. User can create post
2. User can describe their encounter
3. User can place post on map/location
4. User can find posts others created
5. Users can respond to posts to make connection
6. Users can message/chat with connections
7. Users can select which responses to respond to from their post
8. Users can search posts semantically or by location

## 3. Objectives
- Eliminate mock and sample-data behavior from production code paths.
- Ensure authorization and data integrity are enforced at DB and API boundaries.
- Ensure all 8 flows work with real Supabase data and survive refresh/navigation.
- Add repeatable verification via automated tests and smoke scripts.

## 4. Non-Goals (for this plan)
- Major visual redesign.
- New monetization/subscription features.
- Full moderation tooling.
- Push notifications.

## 5. Current Baseline (As Of 2026-02-06)
### Key known gaps
- Discover mixes live posts with `SAMPLE_POSTS`.
- Verification has a mock fallback for numeric sample IDs.
- Search in client currently uses local text matching, not semantic + location.
- `embed-text` function returns embedding but does not persist it to `posts.embedding`.
- Conversations insert policy allows any authenticated user to create a conversation if they self-assign participants.
- Messaging has optimistic + realtime duplicate risk.
- Lint gate currently fails.

## 6. Target End-State
- All user-visible flows are backed by Supabase tables/functions only.
- No sample/mock fallback in runtime production flow.
- Conversation creation is only possible through approved verification/match paths.
- Search supports:
  - semantic relevance (pgvector)
  - location-aware ranking/filtering
- Full release gates pass: lint, test, build, realtime smoke, E2E spec tests.

## 6.1 Readiness Snapshot (2026-02-06)
- Core-flow E2E smoke (`npm run e2e:core`) now passes for all 8 in-scope flows using two real users and live Supabase.
- Realtime smoke (`npm run realtime:smoke`) passes after policy/function alignment fixes.
- Remaining pre-release gaps are operational hardening items (formal RLS audit artifact and bundle-size optimization), not core-flow correctness blockers.

## 7. Workstreams
## W1. Security and Data Integrity
- Harden RLS for conversations/messages/verification transitions.
- Ensure only authorized matching creates active conversations.
- Prevent privilege bypass through direct table inserts.

## W2. Live Data Path Cleanup
- Remove runtime dependency on sample constants for Discover/Messages/Verification.
- Normalize startup/auth behavior to avoid stale local-only state.

## W3. Search and Embedding Pipeline
- Persist embeddings for newly created posts.
- Wire frontend search to `search-posts` function.
- Add location-biased ranking or location filter support.

## W4. Messaging Reliability
- Fix duplicate message rendering.
- Ensure conversation previews and unread counts remain correct under realtime.

## W5. Test and Release Readiness
- Add automated E2E checks for all 8 flows.
- Add explicit release checklist and rollback plan.

## 8. Phase Plan
## Phase 0 - Baseline and Guardrails
Goal: Lock in current behavior and prevent regression while refactoring.

Tasks:
- [x] Capture baseline run outputs:
  - [x] `npm run lint` (fails: 5 errors, 5 warnings)
  - [x] `npm run test` (passes: 39 tests)
  - [x] `npm run build` (passes; large bundle warning)
  - [x] `npm run realtime:smoke` (fails: realtime insert timeout)
- [x] Add/update this spec file at each phase completion.
- [ ] Define "production mode" behavior: no sample/mock runtime fallback.

Acceptance criteria:
- Baseline artifact summary is recorded in this doc's changelog section.

## Phase 1 - Security Hardening First
Goal: Close critical trust-boundary gaps before broadening live usage.

Tasks:
- [x] Replace permissive conversation insert policy with restricted flow:
  - [x] Only poster-approved match path can activate/create conversation.
  - [x] Validate relationship to `verification_attempts` status.
- [x] Ensure `verification_attempts.status` transition rules:
  - [x] responder cannot self-mark matched
  - [x] only post author (or privileged function) can match/reject
- [x] Re-validate message read/update policies after hardening.
- [x] Document policy model in migration comments.

Primary files:
- `app/supabase/migrations/*`
- `app/supabase/functions/verify-answer/index.ts`
- `app/src/components/messages/VerificationInbox.tsx`

Acceptance criteria:
- Unauthorized direct conversation insert attempts fail.
- Legitimate "match and chat" path succeeds.
- No regression in existing verify flow.

## Phase 2 - Post Creation and Discover True Live Path
Goal: Flow 1-4 fully live with no sample fallback.

Tasks:
- [x] Remove Discover runtime merge with `SAMPLE_POSTS`.
- [x] Ensure empty-state behavior is explicit for zero posts.
- [x] Ensure post creation writes all required fields and appears in Discover.
- [x] Confirm geospatial field parsing works for initial fetch + realtime insert.
- [x] Remove mock-only assumptions in UI (IDs, labels, placeholders).

Primary files:
- `app/src/pages/DiscoverPage.tsx`
- `app/src/components/post/PostForm.tsx`
- `app/src/lib/constants.ts` (runtime usage only)

Acceptance criteria:
- Newly published post appears in Discover from DB only.
- Reload persists data correctly (no in-memory dependency).
- No sample-only post records in production UI unless explicitly dev mode.

## Phase 3 - Verification and Poster Selection Flow
Goal: Flow 5 and 7 are real, auditable, and poster-driven.

Tasks:
- [x] Remove numeric-ID mock fallback from verification submit path.
- [x] Ensure all responses are stored in `verification_attempts` with status lifecycle.
- [x] Validate poster inbox grouping and sorting on live data.
- [x] Ensure "Match and chat" creates one active conversation idempotently.
- [x] Validate responder view of pending/matched/rejected states.

Primary files:
- `app/src/lib/verification.ts`
- `app/src/components/discover/VerificationSheet.tsx`
- `app/src/components/messages/VerificationInbox.tsx`
- `app/supabase/functions/verify-answer/index.ts`

Acceptance criteria:
- No mock behavior in verification path.
- Poster can choose specific responses and open chat from matched response.
- Duplicate matching attempts do not create duplicate active conversations.

## Phase 4 - Messaging and Chat Reliability
Goal: Flow 6 fully reliable with realtime + optimistic behavior.

Tasks:
- [x] Implement message de-duplication strategy:
  - [x] local temp message replacement on ack OR
  - [x] authoritative fetch-on-insert reconciliation
- [x] Normalize conversation preview updates from realtime events.
- [x] Ensure unread counts are accurate in both mobile page and desktop drawer.
- [x] Remove sample conversation defaults in production path.
- [x] Ensure unauthenticated `/messages` behavior is correctly gated.

Primary files:
- `app/src/stores/conversations.ts`
- `app/src/pages/MessagesPage.tsx`
- `app/src/pages/ChatPage.tsx`
- `app/src/components/messages/DesktopMessagesView.tsx`

Acceptance criteria:
- Sending one message results in one rendered persisted message.
- Refresh on chat thread shows same canonical history.
- Realtime between two users works in both directions.

## Phase 5 - Semantic + Location Search
Goal: Flow 8 complete and production-grade.

Tasks:
- [x] Wire frontend `useSearch` to call `search-posts` edge function.
- [x] Persist embeddings at post creation time:
  - [x] Update `embed-text` function to write to `posts.embedding`, or
  - [ ] Create DB/RPC write path from trusted function.
- [x] Add location-aware behavior:
  - [x] viewport bias, or
  - [x] explicit location radius filter in search function.
- [x] Add cost/rate controls for embedding-backed search.

Primary files:
- `app/src/hooks/useSearch.ts`
- `app/src/components/discover/SearchBar.tsx`
- `app/supabase/functions/search-posts/index.ts`
- `app/supabase/functions/embed-text/index.ts`
- `app/supabase/migrations/*` (if RPC or index changes needed)

Acceptance criteria:
- Query returns semantically relevant DB posts (not local constants).
- Location-aware ranking/filter is measurable and documented.
- Search behavior consistent after refresh/reload.

## Phase 6 - Quality Gates and Launch Readiness
Goal: Production release confidence.

Tasks:
- [x] Resolve lint failures and establish lint as required gate.
- [ ] Expand tests:
  - [ ] unit tests for modified stores/hooks
  - [ ] integration tests for edge function response contracts
  - [x] E2E suite for all 8 flows
- [x] Run final smoke matrix:
  - [x] auth + create + discover
  - [x] verify + poster review + match
  - [x] chat send/receive/reload
  - [x] semantic/location search
- [ ] Document rollback strategy and migration safety notes.

Acceptance criteria:
- `npm run lint` passes.
- `npm run test` passes.
- `npm run build` passes.
- realtime smoke passes with `.env.codex`.
- E2E matrix passes across desktop/mobile responsive modes.

## 9. Detailed Acceptance Criteria by Core Flow
## Flow 1: Create post
- Auth-gated create path works from desktop and mobile.
- Inserted post exists in `posts` with valid author and location fields.
- Failure states are user-visible and recoverable.

## Flow 2: Describe encounter
- Content validation enforced (char limit, non-empty).
- Persisted content in DB matches submitted text.

## Flow 3: Place post on map/location
- Pin placement and search-selected location both map to valid coordinates.
- `location_point` is correctly persisted and queryable.

## Flow 4: Find posts others created
- Discover feed/map sourced from DB only.
- Filtering by date/seeking works against live records.

## Flow 5: Respond to posts
- Verification submission stores attempt row for responder/post.
- Duplicate submissions follow explicit update/idempotency rule.

## Flow 6: Message/chat with connections
- Conversation opens only for authorized matched participants.
- Messages insert/read/unread/realtime all function correctly.

## Flow 7: Poster selects responses
- Poster can view grouped responses per post.
- Poster can match specific responders and open conversation.

## Flow 8: Semantic/location search
- Search queries hit edge function and RPC, not local search helper.
- Results are semantically ranked and location-aware by defined logic.

## 10. Testing Strategy
## Automated
- Unit (Vitest): stores, search hook behavior, verification adapters.
- Integration (Supabase function contracts): response shape and error propagation.
- Smoke (script): realtime + verify + message path.
- E2E (Playwright): full user journeys with two test users.

## Manual QA
- Mobile viewport (iPhone 16 width) and desktop validation.
- Network interruption scenarios (retry/error UX).
- Session expiry and re-auth continuation paths.

## 11. Operational and Release Plan
## Pre-release checklist
- [x] DB migrations applied and validated on staging.
- [x] Edge functions deployed and secrets verified.
- [ ] RLS policy audit completed.
- [x] Final smoke + E2E pass recorded.

## Rollback strategy
- Keep migrations forward-safe and additive where possible.
- For risky policy changes: include reversible migration path.
- Re-deploy previous function version if new function contract fails.

## 12. Risks and Mitigations
- Risk: RLS hardening blocks legitimate writes.
  - Mitigation: staged testing with two real users before production cutover.
- Risk: Search cost spikes from embeddings.
  - Mitigation: debounce + rate limits + min query length + observability.
- Risk: Realtime race causes duplicate UI records.
  - Mitigation: canonical message ids + optimistic reconciliation.
- Risk: Auth pending-action drift.
  - Mitigation: explicit action-resume tests for verify/create/messages.

## 13. Working Conventions for This Document
- Update this file at end of each phase.
- Keep checkboxes current.
- Add dated notes in changelog with what changed and why.
- If scope shifts, update "Non-Goals" and "Core Flows In Scope" first.

## 14. Changelog
## 2026-02-06
- Created initial living E2E implementation spec.
- Defined phased execution plan, acceptance criteria, and test gates.
- Captured Phase 0 baseline with `.env.codex`:
  - `npm run lint`: failed (`react-hooks/set-state-in-effect`, `react-hooks/purity`, `no-explicit-any`).
  - `npm run test`: passed (`4` files, `39` tests).
  - `npm run build`: passed; bundle warning (`dist/assets/index-BITtYgyS.js` ~2.37 MB, 668.59 kB gzip).
  - `npm run realtime:smoke`: failed (`Realtime insert not received within timeout`).
- Implemented and deployed core E2E changes:
  - Applied DB migrations:
    - `20260206000013_harden_conversation_insert_policy.sql`
    - `20260206000014_update_search_posts_location_bias.sql`
    - `20260206000015_enable_realtime_publication.sql`
  - Deployed edge functions:
    - `embed-text`
    - `search-posts`
  - Removed runtime sample/mock dependencies from Discover/messages/verification core paths.
  - Wired frontend search to `search-posts` and added map-center location bias inputs.
  - Updated `embed-text` to persist post embeddings to `posts.embedding`.
  - Updated poster match flow to set verification status before conversation insert.
  - Added optimistic/realtime de-duplication in mobile and desktop chat UIs.
  - Added auth resume handling for pending `createPost` and `viewMessages`.
- Post-change validation:
  - `npm run lint`: passed
  - `npm run test`: passed (`4` files, `38` tests)
  - `npm run build`: passed (bundle warning persists)
  - `npm run realtime:smoke`: passed
- Added automated core-flow E2E smoke script:
  - `app/scripts/core_flow_e2e.mjs`
  - `npm run e2e:core`
  - Validates all 8 flows in sequence with two real users and live Supabase.
- Hardened search edge function operational controls:
  - Added per-key rate limiting (user/IP), query length bounds, and embedding timeout handling.
  - Deployed `search-posts` with `--no-verify-jwt` to support public/auth-mixed search use cases.
- Fixed edge-function auth mismatch that blocked verification flow:
  - Deployed `verify-answer` with `--no-verify-jwt`.
  - Function performs explicit token validation via `supabase.auth.getUser(token)`.
- Fixed recursive RLS policy bug on message read updates:
  - Added migration `20260206000016_fix_messages_read_policy_recursion.sql`.
  - Applied via `supabase db push --linked`.
- Improved realtime smoke diagnostics and stability:
  - `app/scripts/realtime_smoke.mjs` now reports channel status and visibility details on timeout.
- Final validation (latest run):
  - `npm run lint`: passed
  - `npm run test`: passed (`4` files, `38` tests)
  - `npm run build`: passed (bundle warning persists: `dist/assets/index-B7y3xNYV.js` ~2.33 MB, 659.12 kB gzip)
  - `npm run e2e:core`: passed
  - `npm run realtime:smoke`: passed
