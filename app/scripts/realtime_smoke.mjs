import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'crypto'

const url = process.env.SUPABASE_URL
const publishableKey =
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY
const serviceKey = process.env.SUPABASE_SERVICE_KEY

if (!url || !publishableKey || !serviceKey) {
  console.error(
    'Missing SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY), or SUPABASE_SERVICE_KEY',
  )
  process.exit(1)
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

const makeUserClient = async (accessToken, refreshToken) => {
  const client = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
  client.realtime.setAuth(accessToken)
  return client
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const password = 'SmokeTest123!'
const suffix = randomUUID().slice(0, 8)
const emailA = `smoke_a_${suffix}@example.com`
const emailB = `smoke_b_${suffix}@example.com`

let userAId = null
let userBId = null
let postId = null
let conversationId = null
let messageId = null
let channel = null
let anonA = null
let anonB = null
let clientA = null
let clientB = null
let lastRealtimeStatus = 'INIT'

try {
  const { data: userA, error: userAError } = await admin.auth.admin.createUser({
    email: emailA,
    password,
    email_confirm: true,
  })
  if (userAError) throw userAError
  userAId = userA.user?.id ?? null

  const { data: userB, error: userBError } = await admin.auth.admin.createUser({
    email: emailB,
    password,
    email_confirm: true,
  })
  if (userBError) throw userBError
  userBId = userB.user?.id ?? null

  if (!userAId || !userBId) {
    throw new Error('Failed to create auth users')
  }

  const { error: profileError } = await admin.from('users').insert([
    { id: userAId, display_name: 'Smoke User A', is_anonymous: false },
    { id: userBId, display_name: 'Smoke User B', is_anonymous: false },
  ])
  if (profileError) throw profileError

  anonA = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data: sessionA, error: sessionAError } = await anonA.auth.signInWithPassword({
    email: emailA,
    password,
  })
  if (sessionAError) throw sessionAError
  if (!sessionA.session) throw new Error('Missing session for user A')

  anonB = createClient(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data: sessionB, error: sessionBError } = await anonB.auth.signInWithPassword({
    email: emailB,
    password,
  })
  if (sessionBError) throw sessionBError
  if (!sessionB.session) throw new Error('Missing session for user B')

  clientA = await makeUserClient(sessionA.session.access_token, sessionA.session.refresh_token)
  clientB = await makeUserClient(sessionB.session.access_token, sessionB.session.refresh_token)

  const { data: post, error: postError } = await clientA
    .from('posts')
    .insert({
      author_id: userAId,
      content: 'Smoke test post',
      seeking: 'na',
      post_type: 'location',
      location_name: 'Smoke Test Location',
    })
    .select('id')
    .single()
  if (postError) throw postError
  postId = post.id

  const { data: verifyData, error: verifyError } = await clientB.functions.invoke('verify-answer', {
    body: { post_id: postId, answer: 'smoke' },
  })
  if (verifyError) throw verifyError
  if (!verifyData?.success) throw new Error(verifyData?.error || 'verify-answer failed')

  const { data: attemptRow, error: attemptError } = await clientA
    .from('verification_attempts')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userBId)
    .single()
  if (attemptError) throw attemptError

  const { error: matchError } = await clientA
    .from('verification_attempts')
    .update({
      status: 'matched',
      matched_at: new Date().toISOString(),
    })
    .eq('id', attemptRow.id)
  if (matchError) throw matchError

  const { data: conversationRow, error: conversationError } = await clientA
    .from('conversations')
    .insert({
      post_id: postId,
      participant_1: userAId,
      participant_2: userBId,
    })
    .select('id')
    .single()
  if (conversationError) {
    if (conversationError.code === '23505') {
      const { data: existingConversation, error: existingConversationError } = await clientA
        .from('conversations')
        .select('id')
        .eq('post_id', postId)
        .eq('participant_2', userBId)
        .eq('is_active', true)
        .maybeSingle()
      if (existingConversationError) throw existingConversationError
      if (!existingConversation?.id) throw new Error('Missing conversation after duplicate key')
      conversationId = existingConversation.id
    } else {
      throw conversationError
    }
  } else {
    conversationId = conversationRow.id
  }

  let received = false
  channel = clientA
    .channel(`smoke-${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      () => {
        received = true
      },
    )

  await new Promise((resolve, reject) => {
    channel.subscribe((status) => {
      lastRealtimeStatus = status
      if (status === 'SUBSCRIBED') resolve()
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
        reject(new Error(`Realtime channel status: ${status}`))
      }
    })
  })

  const { data: message, error: messageError } = await clientB
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: userBId,
      content: 'Smoke test message',
    })
    .select('id')
    .single()
  if (messageError) throw messageError
  messageId = message.id

  for (let i = 0; i < 20; i += 1) {
    if (received) break
    await sleep(250)
  }

  if (!received) {
    const { data: visibleToParticipant, error: visibilityError } = await clientA
      .from('messages')
      .select('id, content')
      .eq('id', messageId)
      .maybeSingle()

    if (visibilityError) {
      throw new Error(
        `Realtime insert timeout (last status: ${lastRealtimeStatus}); participant read failed: ${visibilityError.message}`,
      )
    }

    throw new Error(
      `Realtime insert timeout (last status: ${lastRealtimeStatus}); participant can read: ${Boolean(visibleToParticipant?.id)}`,
    )
  }

  console.log('Realtime smoke test: PASSED')
} catch (error) {
  console.error('Realtime smoke test: FAILED')
  console.error(error?.message || error)
  process.exitCode = 1
} finally {
  try {
    if (channel && clientA) await clientA.removeChannel(channel)
  } catch {}

  try {
    if (messageId) await admin.from('messages').delete().eq('id', messageId)
    if (conversationId) await admin.from('conversations').delete().eq('id', conversationId)
    if (postId) {
      await admin
        .from('verification_attempts')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userBId)
      await admin.from('posts').delete().eq('id', postId)
    }
    if (userAId || userBId) {
      await admin.from('users').delete().in('id', [userAId, userBId].filter(Boolean))
    }
  } catch {}

  try {
    if (userAId) await admin.auth.admin.deleteUser(userAId)
    if (userBId) await admin.auth.admin.deleteUser(userBId)
  } catch {}

  try {
    if (clientA) await clientA.realtime.disconnect()
    if (clientB) await clientB.realtime.disconnect()
    if (anonA) await anonA.realtime.disconnect()
    if (anonB) await anonB.realtime.disconnect()
    await admin.realtime.disconnect()
  } catch {}
}
