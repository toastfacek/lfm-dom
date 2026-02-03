---
module: Verification
date: 2026-02-03
problem_type: integration_issue
component: edge-functions
symptoms:
  - "Edge Function returned a non-2xx status code (generic message)"
  - "Verification flow shows unhelpful error to user"
  - "Actual error (e.g. 'Cannot verify your own post') is hidden"
root_cause: error_extraction_mismatch
resolution_type: code_fix
severity: high
tags: [supabase, edge-functions, deno2, error-handling, verification, functions-invoke]
commit: 35641f2
---

# Edge Function Error Handling and Deno 2 Migration

## Problem

Submitting a verification answer via "Was This You?" shows a generic "Edge Function returned a non-2xx status code" error, even when the edge function returns a specific error message like "Cannot verify your own post" or "Already attempted".

## Environment

- Module: Verification Flow
- Stack: Supabase Edge Functions (Deno 2), Supabase JS Client v2, TypeScript
- Affected Components: `app/src/lib/verification.ts`, `app/supabase/functions/verify-answer/index.ts`
- Date: 2026-02-03

## Symptoms

1. User taps "Was This You?", fills in the answer, submits
2. Error toast shows: "Edge Function returned a non-2xx status code"
3. No indication of the actual problem (own post, already attempted, etc.)

## Root Cause

**Error extraction mismatch**: When `supabase.functions.invoke()` receives a non-2xx response, it populates two fields differently:

- `error.message` = generic string: `"Edge Function returned a non-2xx status code"`
- `data` = the actual JSON response body from the edge function, containing `{ success: false, error: "Cannot verify your own post" }`

The client code only read `error.message`:

```typescript
// BAD: only reads the generic message
if (error) throw new Error(error.message)
```

**Secondary issue**: The edge function used deprecated Deno 1 imports (`https://deno.land/std`, `https://esm.sh`) which were failing on the Deno 2 runtime.

## Solution

### 1. Extract error from response body (`app/src/lib/verification.ts:33-39`)

```typescript
if (error) {
  console.error('Verification error:', error)
  // On non-2xx, the response body is still in `data`
  const detail = (data && typeof data === 'object' && data.error)
    ? data.error
    : (error.message || 'Failed to submit verification')
  throw new Error(detail)
}
```

### 2. Update to Deno 2 JSR imports (`app/supabase/functions/verify-answer/index.ts:1-2`)

```typescript
// Before (Deno 1 - deprecated)
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

// After (Deno 2 - JSR)
import "jsr:@supabase/functions-js/edge-runtime.d.ts"
import { createClient } from "jsr:@supabase/supabase-js@2"
```

And `serve(async (req) => {` became `Deno.serve(async (req) => {`.

## Prevention

- **Always check `data` before `error.message`** when using `supabase.functions.invoke()`. The response body contains structured errors; the error object is generic.
- **Pattern for Supabase function calls**:
  ```typescript
  const { data, error } = await supabase.functions.invoke('fn-name', { body })
  if (error) {
    const detail = (data?.error) || error.message || 'Unknown error'
    throw new Error(detail)
  }
  ```
- **Use JSR imports** for all new Supabase Edge Functions (`jsr:@supabase/supabase-js@2`). The `deno.land/std` and `esm.sh` patterns are deprecated on Deno 2.
- **Deploy after updating**: `npx supabase functions deploy <function-name>`

## Related

- Supabase Edge Functions config: `app/supabase/config.toml` (`deno_version = 2`)
- `verify-answer` has `verify_jwt = true` (default) — requires `Authorization: Bearer <token>` header
- The `functions.invoke()` method automatically attaches the session token from the Supabase client
