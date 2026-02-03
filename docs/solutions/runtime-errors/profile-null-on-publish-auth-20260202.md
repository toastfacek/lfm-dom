---
module: Auth
date: 2026-02-02
problem_type: runtime_error
component: authentication
symptoms:
  - "Your profile is still loading. Please wait a moment and try again."
  - "Publishing blocked with profile null despite user being signed in"
  - "ensureProfile failures silently leave profile as null in Zustand store"
root_cause: async_timing
resolution_type: code_fix
severity: high
tags: [supabase, zustand, profile, ensureProfile, race-condition, auth, publish]
---

# Troubleshooting: Profile Null on Publish Despite Being Signed In

## Problem

Users who are signed in (Supabase session active, `user` set in Zustand) cannot publish posts because `profile` is null in the auth store. The PostForm shows "Your profile is still loading" with no recovery path.

## Environment

- Module: Auth / Post Creation
- Stack: React 19, Zustand 5 (immer), Supabase JS v2
- Affected Components: `src/components/post/PostForm.tsx`, `src/stores/auth.ts`
- Date: 2026-02-02

## Symptoms

- Clicking Publish shows "Your profile is still loading. Please wait a moment and try again."
- The error persists on retry — the user is stuck
- `user` is not null (session exists), but `profile` is null (database row not fetched)
- Five previous commits attempted to fix related issues in this area

## What Didn't Work

**Attempted Solution 1:** Profile guard as disabled button state (commit `b2d33d4`)
- **Why it failed:** Left the Publish button permanently disabled when ensureProfile hadn't completed. User had no feedback about what was wrong.

**Attempted Solution 2:** Move guard to inline error on click (commit `8647fb5`)
- **Why it failed:** Better UX (shows error message), but still a dead end — clicking again just shows the same error. No recovery mechanism.

**Attempted Solution 3:** Add error logging to ensureProfile (commit `a588447`)
- **Why it failed:** Made the failure visible in console logs, but didn't fix the actual problem. User still can't publish.

**Attempted Solution 4:** Extract ensureProfile to module level (commit `9b6da02`)
- **Why it failed:** Improved code organization but didn't address the fundamental issue of no recovery when ensureProfile fails.

**Attempted Solution 5:** Wrap ensureProfile in try/catch in onAuthStateChange (commit `b8f3adf`)
- **Why it failed:** Prevented unhandled rejections, but the catch block just logs — profile still stays null.

## Solution

Added an inline profile fetch retry in `handlePublish` (`PostForm.tsx:78-103`). When `profile` is null at publish time, the handler attempts a direct SELECT from the `users` table before giving up:

```typescript
// Before (dead end):
if (!profile) {
  setPublishError('Your profile is still loading. Please wait a moment and try again.')
  return
}

// After (retry with diagnostics):
let currentProfile = profile
if (!currentProfile) {
  console.warn('[LFM Publish] profile is null — attempting inline fetch for', user.id)
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('[LFM Publish] inline profile fetch failed:', error.message, error.code)
  }

  if (data) {
    useAuthStore.setState({ profile: data })
    currentProfile = data
  } else {
    console.error('[LFM Publish] no user row exists for', user.id)
    setPublishError('Your profile could not be loaded. Try signing out and back in.')
    return
  }
}
```

This approach:
1. **Fixes timing issues**: If ensureProfile just hasn't completed, the inline fetch succeeds
2. **Diagnoses deeper issues**: Console logs show exactly whether the fetch fails (network/RLS) or the row doesn't exist (ensureProfile INSERT failed)
3. **Updates the store**: Future actions don't need the fallback
4. **Gives actionable error**: "Try signing out and back in" instead of "wait and try again"

## Why This Works

**Root cause**: `ensureProfile()` in `auth.ts` is called during `initialize()`, which is NOT awaited (fired from `useEffect`). The function makes 1-2 async Supabase queries. If any fail, it logs but doesn't throw — `profile` stays null. The `handlePublish` function had no recovery path.

The data flow has multiple failure points:

```
App mount → useEffect → initialize() [not awaited]
  → onAuthStateChange listener registered
  → supabase.auth.initialize() [may fire TOKEN_REFRESHED]
  → getSession() → ensureProfile() [can fail silently]
                    ↓
              user is set ✓
              profile may still be null ✗
                    ↓
User navigates → fills form → clicks Publish → "profile is still loading" dead end
```

The inline fetch at publish time breaks this dependency chain: even if `ensureProfile` failed during initialization, the publish handler can recover by fetching directly.

## Prevention

1. **Critical async data should have recovery at point of use.** Don't rely solely on initialization-time fetches for data required by user actions. If the data is missing, try to fetch it inline before giving up.

2. **Error messages should be actionable.** "Still loading, try again" is a dead end when the data will never load. "Sign out and back in" gives the user a concrete recovery step.

3. **Pattern for this codebase**: When a Zustand store value is required for an action, and that value is set by an async initialization, the action handler should have a fallback fetch:

```typescript
// Pattern: resilient store-dependent action
const storeValue = useMyStore((s) => s.value)

const handleAction = async () => {
  let value = storeValue
  if (!value) {
    const { data } = await fetchValue()
    if (data) {
      useMyStore.setState({ value: data })
      value = data
    } else {
      showError('Could not load required data.')
      return
    }
  }
  // proceed with action using value
}
```

## Related Issues

- See also: [swallowed-errors-stuck-ui-auth-stack.md](./swallowed-errors-stuck-ui-auth-stack.md) — The earlier fix that added error handling to ensureProfile but didn't add recovery
- Related commits: `b2d33d4`, `8647fb5`, `a588447`, `9b6da02`, `b8f3adf` — Five progressive attempts to fix the auth/profile loading issue
