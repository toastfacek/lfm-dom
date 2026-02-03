---
title: Swallowed errors and stuck UI states across auth stack
category: runtime-errors
components: [auth, conversations, edge-functions, verification]
tags: [error-handling, try-catch, try-finally, stuck-loading, unhandled-rejection, edge-functions]
severity: high
date_solved: 2026-02-02
commit: b8f3adf
---

# Swallowed Errors and Stuck UI States Across Auth Stack

## Symptom

Multiple auth-related flows could leave the UI in a permanently stuck state after network or server errors:

- **Sign-in buttons frozen** on "Sending..." or "Verifying..." after OTP flow errors
- **Conversations page stuck** on loading spinner after auth session expiry
- **Verification submissions** failing with cryptic errors on malformed responses
- **Edge functions** returning opaque 500 errors on malformed request bodies or empty OpenAI responses
- **Auth state listener** silently swallowing `ensureProfile` failures (unhandled promise rejection)

None of these produced user-visible error messages. The only recovery was a full page refresh.

## Root Cause

Six categories of missing error handling across 7 files:

| Pattern | Files | Problem |
|---------|-------|---------|
| `await` without try/finally | `AuthSheet.tsx` | Loading flag set before await, cleared after — if await throws, flag stays true forever |
| Async call before try block | `conversations.ts` | `getUser()` called outside try — network error skips the catch block entirely |
| No try/catch on callback | `auth.ts` | `ensureProfile()` in `onAuthStateChange` — throws become unhandled rejections |
| `req.json()` uncaught | `search-posts`, `embed-text`, `verify-answer` | Malformed body throws, no local catch — 500 with no context |
| Array access without bounds check | `search-posts`, `embed-text` | `data.data[0].embedding` — empty OpenAI response causes TypeError |
| Response shape not validated | `verification.ts` | `data.success` accessed without checking `data` is an object |

## Solution

### 1. Wrap `ensureProfile` in `onAuthStateChange` (auth.ts)

```typescript
// Before: unhandled rejection if ensureProfile throws
await ensureProfile(session.user.id, set)

// After: auth state sets even if profile fetch fails
try {
  await ensureProfile(session.user.id, set)
} catch (error) {
  console.error('[LFM Auth] ensureProfile failed in onAuthStateChange:', error)
}
```

### 2. try/finally for UI loading states (AuthSheet.tsx)

```typescript
// Before: isSending stays true if signInWithOtp throws
setIsSending(true)
await signInWithOtp(email.trim())
setIsSending(false)

// After: finally guarantees reset
setIsSending(true)
try {
  await signInWithOtp(email.trim())
  if (!useAuthStore.getState().authError) {
    setStep('code')
  }
} finally {
  setIsSending(false)
}
```

Same pattern applied to `handleVerifyCode`.

### 3. Move async auth check inside try block (conversations.ts)

```typescript
// Before: getUser() outside try — its errors bypass the catch
const { data: { user } } = await supabase.auth.getUser()
if (!user) return
set((state) => { state.isLoading = true })
try { ... }

// After: getUser() inside try — errors caught, isLoading reset
set((state) => { state.isLoading = true })
try {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  // ...
} catch (error) {
  // isLoading reset here
}
```

Applied to both `fetchConversations` and `sendMessageToSupabase`.

### 4. Guard `req.json()` in edge functions

```typescript
// Before: malformed body crashes with 500
const { query } = await req.json()

// After: structured 400 error
let query: string
try {
  const body = await req.json()
  query = body.query
} catch {
  return new Response(JSON.stringify({ error: 'Invalid JSON body' }), {
    status: 400,
    headers: { 'Content-Type': 'application/json' },
  })
}
```

Applied to `search-posts`, `embed-text`, and `verify-answer`.

### 5. Guard OpenAI embedding response (search-posts, embed-text)

```typescript
// Before: TypeError if data.data is empty
const embedding = data.data[0].embedding

// After: explicit 502 on empty response
if (!data?.data?.length) {
  return new Response(JSON.stringify({ error: 'Empty embedding response from OpenAI' }), {
    status: 502,
    headers: { 'Content-Type': 'application/json' },
  })
}
const embedding = data.data[0].embedding
```

### 6. Validate response structure (verification.ts)

```typescript
// Before: TypeError if data is null/undefined
if (!data.success) { ... }

// After: explicit check
if (!data || typeof data !== 'object') {
  throw new Error('Unexpected response from verification service')
}
if (!data.success) { ... }
```

## Prevention

### Rules for async error handling in this codebase

1. **Any `await` that gates UI state must be in try/finally.** The `finally` block resets the loading/pending flag. Not try/catch — try/**finally**.

2. **Every async call in a Zustand action must be inside the try block.** If `getUser()` or any precondition check can throw, it goes inside try — not before it.

3. **Edge functions: always catch `req.json()`.** Return a 400 with `{ error: 'Invalid JSON body' }`. Never let it bubble to a generic 500.

4. **Always bounds-check external API responses before array access.** `if (!data?.data?.length)` before `data.data[0]`.

5. **Validate response shape before accessing properties.** `if (!data || typeof data !== 'object')` before `data.someField`.

### Existing patterns to follow

- `auth.ts` `signOut()` — clears local state regardless of server response (defensive)
- `auth.ts` `initialize()` — multiple error layers with `finally` always resetting `isLoading`
- `PostForm.tsx` — maps specific Supabase error codes (23503, 23514, 42501) to user messages
- `VerificationSheet.tsx` — try/catch/finally with `err instanceof Error` type guard

## Related Issues

- See also: [profile-null-on-publish-auth-20260202.md](./profile-null-on-publish-auth-20260202.md) — Follow-up fix adding inline profile recovery when ensureProfile fails silently

## Related Commits

- `abb3332` — Fix sign out button doing nothing when Supabase call fails
- `9b6da02` — Extract ensureProfile to module level and call from verifyOtp
- `a588447` — Add error logging to ensureProfile for debugging profile load failures
- `8647fb5` — Move profile guard from button disabled state to inline error on click
- `b2d33d4` — Fix post publishing failures with profile guard and inline errors
