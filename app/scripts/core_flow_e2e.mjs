import { createClient } from '@supabase/supabase-js'
import { randomUUID } from 'crypto'

const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY || !SUPABASE_SERVICE_KEY) {
  console.error(
    'Missing SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (or SUPABASE_ANON_KEY), or SUPABASE_SERVICE_KEY',
  )
  process.exit(1)
}

const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
})

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function makeUserClient(accessToken, refreshToken) {
  const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
  client.realtime.setAuth(accessToken)
  return client
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

function flowLabel(flowNumber, message) {
  console.log(`[Flow ${flowNumber}] ${message}`)
}

const password = 'CoreE2E123!'
const suffix = randomUUID().slice(0, 8)
const emailA = `core_a_${suffix}@example.com`
const emailB = `core_b_${suffix}@example.com`

const locationLat = 40.7527
const locationLng = -73.9772
const postContent = `You wore a neon green scarf by Grand Central (${suffix})`

let userAId = null
let userBId = null
let postId = null
let conversationId = null
let messageId = null
let anonA = null
let anonB = null
let clientA = null
let clientB = null
let accessTokenA = null
let accessTokenB = null

try {
  // ---------------------------------------------------------------------------
  // Setup two real authenticated users
  // ---------------------------------------------------------------------------
  flowLabel('setup', 'Creating two users and profiles')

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

  assert(userAId && userBId, 'Failed to create auth users')

  const { error: profileError } = await admin.from('users').insert([
    { id: userAId, display_name: 'Core E2E User A', is_anonymous: false },
    { id: userBId, display_name: 'Core E2E User B', is_anonymous: false },
  ])
  if (profileError) throw profileError

  anonA = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data: sessionA, error: sessionAError } = await anonA.auth.signInWithPassword({
    email: emailA,
    password,
  })
  if (sessionAError) throw sessionAError
  assert(sessionA.session, 'Missing session for user A')
  accessTokenA = sessionA.session.access_token

  anonB = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
  const { data: sessionB, error: sessionBError } = await anonB.auth.signInWithPassword({
    email: emailB,
    password,
  })
  if (sessionBError) throw sessionBError
  assert(sessionB.session, 'Missing session for user B')
  accessTokenB = sessionB.session.access_token

  clientA = await makeUserClient(sessionA.session.access_token, sessionA.session.refresh_token)
  clientB = await makeUserClient(sessionB.session.access_token, sessionB.session.refresh_token)

  // ---------------------------------------------------------------------------
  // Flow 1/2/3: create post + encounter description + map location
  // ---------------------------------------------------------------------------
  flowLabel(1, 'Creating post')
  flowLabel(2, 'Persisting encounter description')
  flowLabel(3, 'Persisting map location')

  const { data: insertedPost, error: insertPostError } = await clientA
    .from('posts')
    .insert({
      author_id: userAId,
      content: postContent,
      seeking: 'na',
      post_type: 'location',
      location_name: 'Grand Central Terminal',
      location_point: `POINT(${locationLng} ${locationLat})`,
      verification_question: 'What color was my scarf?',
    })
    .select('id')
    .single()

  if (insertPostError) throw insertPostError
  postId = insertedPost.id

  const { data: persistedPost, error: persistedPostError } = await admin
    .from('posts')
    .select('content, location_name, location_point')
    .eq('id', postId)
    .single()
  if (persistedPostError) throw persistedPostError

  assert(
    persistedPost.content === postContent,
    'Post content did not match submitted encounter description',
  )
  assert(
    Boolean(persistedPost.location_point),
    'Post location_point was not persisted',
  )

  // ---------------------------------------------------------------------------
  // Flow 4: discover/find others' posts
  // ---------------------------------------------------------------------------
  flowLabel(4, 'Second user can discover first user post')

  const { data: discoveredPost, error: discoverError } = await clientB
    .from('posts')
    .select('id, author_id, content')
    .eq('id', postId)
    .single()
  if (discoverError) throw discoverError

  assert(discoveredPost.author_id === userAId, 'Discover returned wrong post author')
  assert(discoveredPost.content === postContent, 'Discover returned wrong post content')

  // ---------------------------------------------------------------------------
  // Flow 5: respond to post
  // ---------------------------------------------------------------------------
  flowLabel(5, 'Responder submits verification attempt')

  const { data: verifyData, error: verifyError } = await clientB.functions.invoke('verify-answer', {
    body: { post_id: postId, answer: 'green' },
    headers: accessTokenB ? { Authorization: `Bearer ${accessTokenB}` } : undefined,
  })
  if (verifyError) {
    console.error('[Flow 5] verify invoke error:', verifyError)
    console.error('[Flow 5] verify error payload:', JSON.stringify(verifyData))
    throw verifyError
  }

  console.log('[Flow 5] verify payload:', JSON.stringify(verifyData))
  assert(verifyData?.success === true, 'verify-answer did not return success')
  assert(
    verifyData?.status === 'pending' || verifyData?.status === 'matched',
    'Expected verify-answer status to be pending or matched',
  )
  if (verifyData?.status) {
    console.log(`[Flow 5] verify status: ${verifyData.status}`)
  }
  if (typeof verifyData?.conversation_id === 'string' && verifyData.conversation_id.length > 0) {
    conversationId = verifyData.conversation_id
  }

  // ---------------------------------------------------------------------------
  // Flow 7: post author selects response and matches
  // ---------------------------------------------------------------------------
  flowLabel(7, 'Post author reviews response and matches')

  const { data: attemptRow, error: attemptFetchError } = await clientA
    .from('verification_attempts')
    .select('id, status')
    .eq('post_id', postId)
    .eq('user_id', userBId)
    .single()
  if (attemptFetchError) throw attemptFetchError

  assert(
    attemptRow.status === 'pending' || attemptRow.status === 'matched',
    'Verification attempt should be pending or matched',
  )

  const { error: unauthorizedInsertError } = await clientB
    .from('conversations')
    .insert({
      post_id: postId,
      participant_1: userAId,
      participant_2: userBId,
    })
    .select('id')
    .single()

  assert(unauthorizedInsertError, 'Responder should not be allowed to create conversation')

  if (!conversationId) {
    if (attemptRow.status !== 'matched') {
      const { error: matchError } = await clientA
        .from('verification_attempts')
        .update({
          status: 'matched',
          matched_at: new Date().toISOString(),
        })
        .eq('id', attemptRow.id)
      if (matchError) throw matchError
    }

    const { data: createdConversation, error: conversationError } = await clientA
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
        assert(existingConversation?.id, 'Missing conversation after duplicate insert path')
        conversationId = existingConversation.id
      } else {
        throw conversationError
      }
    } else {
      conversationId = createdConversation.id
    }
  }

  assert(conversationId, 'Conversation id missing after match')

  // ---------------------------------------------------------------------------
  // Flow 6: chat with matched connection
  // ---------------------------------------------------------------------------
  flowLabel(6, 'Matched users can message each other')

  const { data: insertedMessage, error: messageError } = await clientB
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: userBId,
      content: `Core E2E hello (${suffix})`,
    })
    .select('id')
    .single()
  if (messageError) throw messageError
  messageId = insertedMessage.id

  let messageVisibleToParticipant = false
  for (let i = 0; i < 20; i += 1) {
    const { data: persistedMessage, error: persistedMessageError } = await clientA
      .from('messages')
      .select('id, content, read_at')
      .eq('id', messageId)
      .single()
    if (persistedMessageError) throw persistedMessageError
    if (persistedMessage.content.includes('Core E2E hello')) {
      messageVisibleToParticipant = true
      break
    }
    await sleep(250)
  }
  assert(messageVisibleToParticipant, 'Inserted message did not become visible to conversation participant')

  const { error: readError } = await clientA
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('id', messageId)
    .neq('sender_id', userAId)
  if (readError) throw readError

  // ---------------------------------------------------------------------------
  // Flow 8: semantic + location search
  // ---------------------------------------------------------------------------
  flowLabel(8, 'Semantic and location search returns nearby relevant posts')

  const { data: embedData, error: embedError } = await clientA.functions.invoke('embed-text', {
    body: { id: postId, text: postContent },
    headers: accessTokenA ? { Authorization: `Bearer ${accessTokenA}` } : undefined,
  })
  if (embedError) {
    console.error('[Flow 8] embed invoke error:', embedError)
    console.error('[Flow 8] embed payload:', JSON.stringify(embedData))
    throw embedError
  }
  assert(embedData?.success === true, 'Embedding function did not report success')

  let embeddingReady = false
  for (let i = 0; i < 10; i += 1) {
    const { data: embeddingRow, error: embeddingFetchError } = await admin
      .from('posts')
      .select('embedding')
      .eq('id', postId)
      .single()
    if (embeddingFetchError) throw embeddingFetchError
    if (embeddingRow?.embedding) {
      embeddingReady = true
      break
    }
    await sleep(300)
  }
  assert(embeddingReady, 'Post embedding was not persisted in time')

  const { data: nearSearchData, error: nearSearchError } = await clientB.functions.invoke('search-posts', {
    body: {
      query: `neon green scarf ${suffix}`,
      lat: locationLat,
      lng: locationLng,
      radius_meters: 2000,
    },
    headers: accessTokenB ? { Authorization: `Bearer ${accessTokenB}` } : undefined,
  })
  if (nearSearchError) {
    console.error('[Flow 8] near search invoke error:', nearSearchError)
    console.error('[Flow 8] near search payload:', JSON.stringify(nearSearchData))
    throw nearSearchError
  }

  const nearIds = Array.isArray(nearSearchData?.results)
    ? nearSearchData.results.map((row) => row.id)
    : []
  assert(nearIds.includes(postId), 'Nearby semantic search did not return created post')

  const { data: farSearchData, error: farSearchError } = await clientB.functions.invoke('search-posts', {
    body: {
      query: `neon green scarf ${suffix}`,
      lat: 34.0522,
      lng: -118.2437,
      radius_meters: 500,
    },
    headers: accessTokenB ? { Authorization: `Bearer ${accessTokenB}` } : undefined,
  })
  if (farSearchError) {
    console.error('[Flow 8] far search invoke error:', farSearchError)
    console.error('[Flow 8] far search payload:', JSON.stringify(farSearchData))
    throw farSearchError
  }

  const farIds = Array.isArray(farSearchData?.results)
    ? farSearchData.results.map((row) => row.id)
    : []
  assert(!farIds.includes(postId), 'Far-away location search unexpectedly returned NYC post')

  console.log('Core flow e2e smoke: PASSED')
} catch (error) {
  console.error('Core flow e2e smoke: FAILED')
  console.error(error?.message || error)
  process.exitCode = 1
} finally {
  try {
    if (messageId) await admin.from('messages').delete().eq('id', messageId)
    if (conversationId) await admin.from('conversations').delete().eq('id', conversationId)
    if (postId) {
      await admin
        .from('verification_attempts')
        .delete()
        .eq('post_id', postId)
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
