// TODO: Implement when Supabase Auth is wired up
//
// Edge Function: verify-answer
//
// Request body:
//   { post_id: number, user_id: string, answer: string }
//
// Response:
//   { success: boolean, conversation_id: number | null }
//
// Logic:
//   1. Validate the request (post exists, user hasn't already attempted)
//   2. Insert row into `verification_attempts`
//      - post_id, user_id, answer_text, created_at
//   3. Create a `conversations` row linking poster ↔ responder
//   4. Return { success: true, conversation_id }
//
// Notes:
//   - Soft-signal model: no bcrypt comparison, all answers forwarded
//   - Rate limit: one attempt per user per post (unique constraint)
//   - RLS: function runs with service_role key

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  // TODO: Parse body, validate auth, insert records
  const _body = await req.json()

  return new Response(
    JSON.stringify({ success: false, conversation_id: null, error: 'Not implemented' }),
    { status: 501, headers: { 'Content-Type': 'application/json' } },
  )
})
