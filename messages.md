# Supabase Messaging Audit and Plan

Date: 2026-02-03

## Audit scope
- Local repo review of Supabase schema, RLS, edge functions, and client wiring.
- Supabase CLI: project ref `btjcqshfvnzmlcylhzsd` confirmed (lookforme).
- Remote schema dump via `supabase db dump --linked --schema public` (Docker required).
- Supabase CLI functions list reviewed (deployment + verify_jwt flags).
- Not performed: remote SQL queries against `pg_publication_tables` (no direct query tool in CLI).

## Current state (findings)

### Supabase project and config
- Project ref in repo matches CLI-linked project: `btjcqshfvnzmlcylhzsd` (East US).
- Local config has realtime enabled in `app/supabase/config.toml`.
- Client uses `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from env.

### Database schema and RLS (remote dump)
- Tables and indexes for `conversations`, `messages`, and `verification_attempts` exist and match local migrations.
- `verification_attempts` has a unique constraint on `(post_id, user_id)`.
- No uniqueness constraint to prevent duplicate conversations for the same post/responder pair (addressed by new migration below).
- RLS policies allow participants to read and insert messages.
- RLS update policy for `messages` does not restrict updates to `read_at` only; content edits are possible by participants (addressed by new migration below).

### Edge function (verify-answer)
- `verify-answer` is deployed and `verify_jwt` is enabled.
- It inserts `verification_attempts` then inserts a conversation.
- Idempotent behavior added: returns existing active conversation if present; duplicate insert falls back to existing conversation id.

### Realtime
- Client subscribes to `messages` and `posts` inserts.
- Remote DB check (`pg_publication_tables`) shows **no public tables** in realtime publications.
  - Only `realtime.messages_YYYY_MM_DD` tables are present under `supabase_realtime_messages_publication`.
  - `public.messages` / `public.conversations` / `public.posts` are **not** in `supabase_realtime`.
- Conversation list does not update on realtime events (only chat panels update local state).

### Client wiring (messages)
- Store defaults to `SAMPLE_CONVERSATIONS`; real conversations are only loaded when authenticated.
- `mapDbMessage` fixed to use `sender_id` for `isFromMe`.
- Conversation list uses a joined `last_messages` array without explicit ordering.
- Navigating to `/messages/:id` can redirect back to `/messages` if the conversation is not already in the store.

## Gaps / risks
- Message flow breaks when Supabase is unreachable (fallback to sample data -> mock conversation ids).
- Duplicate conversations are prevented for active threads (partial unique index), but historical duplicates could still exist if `is_active` is toggled manually.
- Conversation list may show incorrect last message or timestamp (unordered join).
- Realtime will not update the list view or unread state until public tables are added to `supabase_realtime`.
- Read receipts are implemented in client, but depend on the new RLS policy and realtime publication.

## Plan to enable connection -> message flow

### Phase 0: Preflight (environment and project sanity)
- Ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `app/.env`.
- Confirm the repo is linked to the correct project (CLI already shows `btjcqshfvnzmlcylhzsd`).
- Start Docker if you want to use local Supabase; otherwise use remote for testing.

### Phase 1: Database hardening (remote)
- Add a uniqueness constraint to prevent duplicate conversations per post/responder:
  - Implemented as a **partial unique index** on `(post_id, participant_2)` where `is_active` is true.
  - Migration: `app/supabase/migrations/20260203000011_conversations_messages_hardening.sql`
- Update RLS update policy on `messages` to only permit `read_at` changes:
  - Enforced by requiring all other fields to match the existing row and restricting updates to non-senders.
  - Migration: `app/supabase/migrations/20260203000011_conversations_messages_hardening.sql`
- Optional: add a view or RPC to fetch conversation list with last message already resolved.

### Phase 2: Edge function idempotency (verify-answer)
- Implemented:
  - Check if a conversation already exists for `(post_id, participant_2 = user.id)` and return its id.
  - On duplicate insert error (`23505`), fetch and return the existing conversation id.
- Optional: wrap inserts in a transaction to avoid race conditions under heavy concurrency.

### Phase 3: Realtime enablement
- Add public tables to realtime publication:
  - `alter publication supabase_realtime add table public.messages, public.conversations, public.posts;`
- Optional: only add `public.messages` + `public.conversations` if posts realtime isn't needed.
- Decide whether to rely on realtime or a poll/refresh strategy for conversation list updates.
- Note: the CLI login role cannot alter `supabase_realtime` (owner is `postgres`); run this in the Supabase SQL editor or as `postgres`/`supabase_admin`.

### Phase 4: Client data flow fixes
- Initialize conversations to `[]` for authed users; do not default to sample data in production.
- Fix `mapDbMessage` to use `sender_id === currentUserId` instead of `is_from_me` (done in store).
- Consolidate realtime handling so incoming messages update both:
  - The active chat panel
  - The conversation list preview (last message + timestamp) (done in chat + drawer)

### Phase 5: Connection -> message flow UX
- On verification success, immediately add the conversation to the store or refetch conversations.
- If `/messages/:id` is opened and the conversation is missing, fetch that conversation by id instead of redirecting.
- If verification returns a conversation id but the list is empty, show a temporary conversation placeholder while fetching details.

### Phase 6: Read receipts and presence
- Implement `markMessagesAsRead` to set `read_at` for messages where `sender_id != currentUserId`.
- Add unread badge counts to the conversation list.
- Optional: add lightweight "typing" or "last seen" via presence if needed later.

### Phase 7: Tests and QA
- Add store tests for:
  - `mapDbMessage` mapping
  - `fetchConversations` last-message mapping order
  - Realtime list updates
- Manual QA flow (remote):
  1) User A creates post, User B verifies -> conversation created.
  2) User B sends message -> User A sees it in list and chat in realtime.
  3) User A replies -> User B sees it in realtime.
  4) Read receipts update `read_at` and UI unread counts.

## Connection -> message flow (intended sequence)
1) User A posts (row in `posts`).
2) User B submits verification via `verify-answer` edge function.
3) Edge function inserts `verification_attempts` and `conversations` (or returns existing).
4) Client receives `conversation_id`, adds it to store, navigates to `/messages/:id`.
5) User B sends first message -> row inserted in `messages`.
6) User A receives realtime insert, conversation list updates, chat view shows new message.
7) Both sides mark messages read on open.

## Open decisions
- Keep sample posts/conversations in production, or gate them to dev-only?
- Should verification auto-send a system message (ex: "Matched on your post")?
- Should conversation list always be driven by realtime, or periodic refresh is enough?
