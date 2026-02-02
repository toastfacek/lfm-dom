# Supabase Auth + Full Connection Flow

## Overview

Wire up Supabase Auth (email OTP), implement the verify-answer edge function, and replace all mocked data flows (verification, conversations, messaging) with real Supabase queries and Realtime subscriptions.

## Key Decisions

- **Auth method**: Email OTP (6-digit code, no app-switching). `signInWithOtp({ email })` → user enters code → `verifyOtp({ email, token, type: 'email' })`.
- **Auth gating**: No route guards. Gate specific *actions* (verify, post, messages) — anonymous browsing stays free.
- **Pending action pattern**: When an unauthenticated user triggers a gated action, queue the intent in the auth store, show AuthSheet, resume after auth.
- **Soft-signal model**: Edge function records all verification answers and creates conversations — no pass/fail gate. Poster decides who to engage.
- **ID migration**: Frontend types change from `id: number` to `id: string` (UUIDs). Sample data IDs become string literals (`'1'`, `'2'`). Done as an early atomic step to avoid cascading issues.

---

## Phase A: ID Type Migration

### Step 1: Migrate ID types from number to string

All Supabase tables use UUID strings. Frontend currently uses `id: number`.

**`app/src/lib/types.ts`** — Change `Post.id`, `Conversation.id`, `Message.id` to `string`.

**`app/src/lib/constants.ts`** — Convert sample data IDs to strings (e.g., `id: 1` → `id: '1'`). Update `SAMPLE_CONVERSATIONS` message IDs similarly.

**Ripple updates** (number → string comparisons):
- `app/src/stores/conversations.ts` — `sendMessage(conversationId: string, ...)`, ID math → string logic
- `app/src/pages/ChatPage.tsx` — `c.id === Number(id)` → `c.id === id`
- `app/src/pages/MessagesPage.tsx` — same pattern
- `app/src/components/messages/DesktopMessagesView.tsx` — same pattern
- `app/src/pages/DiscoverPage.tsx` — `markerElementsRef` key type, `handleVerificationSuccess` param type
- `app/src/lib/verification.ts` — return type becomes `string`
- `app/src/components/discover/VerificationSheet.tsx` — `onSuccess` param type

---

## Phase B: Auth Foundation

### Step 2: Create auth store (`app/src/stores/auth.ts`)

New Zustand store following existing patterns (plain `create` with immer).

```
State:
  user: User | null              // Supabase auth user
  session: Session | null        // Supabase session
  profile: Tables<'users'> | null
  isLoading: boolean             // true while checking initial session
  isAuthSheetOpen: boolean
  pendingAction: PendingAction | null
  authError: string | null

Actions:
  initialize()          // getSession + onAuthStateChange listener
  signInWithOtp(email)  // sends OTP email
  verifyOtp(email, token)
  signOut()
  openAuthSheet(pendingAction?)
  closeAuthSheet()
  clearPendingAction()
```

`PendingAction` type:
```typescript
type PendingAction =
  | { type: 'verify' }
  | { type: 'createPost' }
  | { type: 'viewMessages' }
```

On `SIGNED_IN` event: upsert user row (`supabase.from('users').upsert({ id: user.id, is_anonymous: false }, { onConflict: 'id' })`), then fetch full profile.

### Step 3: Initialize auth on mount (`app/src/App.tsx`)

Add `useEffect(() => { useAuthStore.getState().initialize() }, [])` at top of `App`.

### Step 4: Create AuthSheet component (`app/src/components/auth/AuthSheet.tsx`)

Responsive bottom sheet (mobile) / modal (desktop), matching `VerificationSheet` pattern. Two internal steps:

1. **Email step**: Input field, "Continue" button. Contextual copy based on `pendingAction` (e.g., "Sign in to respond to this post").
2. **Code step**: 6-digit input, "Verify" button. "Check your email" helper text. Error display.

Render inside `AppShell.tsx` so it's available on any page.

**Files:**
- `app/src/components/auth/AuthSheet.tsx` (new)
- `app/src/components/layout/AppShell.tsx` (add `<AuthSheet />`)

### Step 5: Gate actions with auth checks

**"Was This You?" in `DiscoverPage.tsx`**: `handleWasThisYou` checks `useAuthStore.getState().user`. If null, calls `openAuthSheet({ type: 'verify' })` and returns. Add an effect that resumes (opens VerificationSheet) when auth completes with a `verify` pending action.

**Post creation in `PostPage.tsx` and `DesktopTopBar.tsx`**: Check auth before navigating to `/post/pin`. If null, `openAuthSheet({ type: 'createPost' })`.

**Messages tab in `TabBar.tsx`**: Check auth before navigating to `/messages`. If null, `openAuthSheet({ type: 'viewMessages' })`.

---

## Phase C: Edge Function

### Step 6: Implement verify-answer (`app/supabase/functions/verify-answer/index.ts`)

Replace the 501 stub:

1. Extract JWT from `Authorization` header, validate with `supabase.auth.getUser()`
2. Parse body: `{ post_id, answer }`
3. Fetch post to get `author_id` — reject if self-verification
4. Insert `verification_attempts` row (`was_correct: true` — soft-signal model)
5. Handle unique constraint violation (23505) → 409 "Already attempted"
6. Insert `conversations` row (`participant_1: author_id, participant_2: user.id`)
7. Return `{ success: true, conversation_id }`

Uses service_role client for inserts (bypasses RLS for cross-user conversation creation). User JWT still validated for identity.

CORS headers included for dev (`Access-Control-Allow-Origin: *`).

---

## Phase D: Wire Frontend to Backend

### Step 7: Replace mock verification (`app/src/lib/verification.ts`)

Replace mock `submitVerification` with:
```typescript
const { data, error } = await supabase.functions.invoke('verify-answer', {
  body: { post_id: postId, answer },
})
```

Keep a fallback path: if `postId` starts with a sample-data prefix, use the old mock. Otherwise call the real edge function. This allows incremental migration while sample posts are still in use.

Update `VerificationSheet.tsx` to pass string `post.id` and handle error states (already attempted, network failure).

### Step 8: Wire conversations store to Supabase (`app/src/stores/conversations.ts`)

Add new actions:
- `fetchConversations()` — query `conversations` table joined with `messages`, `users` (for display_name), and `posts` (for location/content). Map DB rows to frontend `Conversation` type.
- `sendMessageToSupabase(conversationId, content)` — insert into `messages` table, optimistic local update.
- `subscribeToMessages(conversationId)` — Supabase Realtime channel on `messages` table filtered by `conversation_id`. Returns unsubscribe function.

Initialization: if user is authenticated, `fetchConversations()` on mount. If not, show sample data or empty state.

### Step 9: Wire messaging pages

**`ChatPage.tsx`**: On mount, call `fetchMessages(conversationId)`. `handleSend` calls `sendMessageToSupabase`. Subscribe to Realtime on mount, unsubscribe on unmount.

**`MessagesPage.tsx`**: Call `fetchConversations()` on mount. Display real conversations for authenticated users.

**`DesktopMessagesView.tsx`**: Same wiring as ChatPage for the drawer chat panel.

### Step 10: Mark messages as read

When opening a conversation, update `messages.read_at` for all unread messages from the other participant:
```typescript
supabase.from('messages')
  .update({ read_at: new Date().toISOString() })
  .eq('conversation_id', conversationId)
  .neq('sender_id', userId)
  .is('read_at', null)
```

### Step 11: Wire ProfilePage (`app/src/pages/ProfilePage.tsx`)

- Show user email/display_name from auth store profile
- Add Sign Out button → `useAuthStore.getState().signOut()`
- If not signed in, show Sign In button → `openAuthSheet()`

---

## Files Modified (Complete List)

| File | Action | Phase |
|------|--------|-------|
| `src/lib/types.ts` | Modify — IDs to string | A |
| `src/lib/constants.ts` | Modify — sample data IDs to strings | A |
| `src/stores/conversations.ts` | Modify — string IDs, add Supabase actions | A, D |
| `src/pages/ChatPage.tsx` | Modify — string IDs, Supabase wiring | A, D |
| `src/pages/MessagesPage.tsx` | Modify — string IDs, fetch real data | A, D |
| `src/components/messages/DesktopMessagesView.tsx` | Modify — string IDs, Supabase wiring | A, D |
| `src/pages/DiscoverPage.tsx` | Modify — string IDs, auth gating | A, B |
| `src/lib/verification.ts` | Modify — real edge function call | A, D |
| `src/components/discover/VerificationSheet.tsx` | Modify — string IDs, error handling | A, D |
| `src/stores/auth.ts` | **New** — auth store | B |
| `src/components/auth/AuthSheet.tsx` | **New** — auth UI | B |
| `src/components/layout/AppShell.tsx` | Modify — add AuthSheet | B |
| `src/App.tsx` | Modify — initialize auth | B |
| `src/pages/PostPage.tsx` | Modify — auth gate | B |
| `src/components/layout/DesktopTopBar.tsx` | Modify — auth gate | B |
| `src/components/layout/TabBar.tsx` | Modify — auth gate messages | B |
| `supabase/functions/verify-answer/index.ts` | Modify — full implementation | C |
| `src/pages/ProfilePage.tsx` | Modify — real user data | D |

---

## Verification

1. **Auth flow**: Start app → tap "Was This You?" → AuthSheet appears → enter email → receive OTP → enter code → session established → VerificationSheet opens
2. **Verification**: Answer question → edge function creates verification_attempts + conversations rows → success screen → navigate to chat
3. **Messaging**: Send message in chat → message persists in Supabase → open a second browser tab → message appears via Realtime
4. **Session persistence**: Refresh browser → user stays logged in (JWT in localStorage)
5. **Rate limiting**: Try to verify same post twice → 409 "Already attempted" error shown
6. **Sign out**: Profile → Sign Out → session cleared → gated actions prompt auth again
7. **Build check**: `npm run build` passes (TypeScript + Vite)
