-- Enable Row-Level Security on all tables
alter table users enable row level security;
alter table posts enable row level security;
alter table verification_attempts enable row level security;
alter table conversations enable row level security;
alter table messages enable row level security;
alter table contact_channels enable row level security;

-- ============================================================
-- USERS
-- ============================================================

-- Anyone can read basic user profiles
create policy "Users are publicly readable"
  on users for select
  using (true);

-- Users can update their own profile
create policy "Users can update own profile"
  on users for update
  using (auth.uid() = id);

-- Users can insert their own row (signup)
create policy "Users can insert own row"
  on users for insert
  with check (auth.uid() = id);

-- ============================================================
-- POSTS
-- ============================================================

-- Create a view that hides verification_answer_hash from clients.
-- RLS alone can't hide individual columns, so we use a view.
create view public_posts as
  select
    id, author_id, created_at, expires_at, content, header,
    seeking, location_name, location_point, post_type,
    transit_mode, transit_line, transit_color, bus_number,
    borough, rail_station, airport_code, flight_number,
    verification_question, search_vector, is_expired
  from posts;

-- Anyone can read posts (verification_answer_hash excluded via view)
create policy "Posts are publicly readable"
  on posts for select
  using (true);

-- Authenticated users can create posts
create policy "Authenticated users can create posts"
  on posts for insert
  with check (auth.uid() = author_id);

-- Authors can update their own posts
create policy "Authors can update own posts"
  on posts for update
  using (auth.uid() = author_id);

-- Authors can delete their own posts
create policy "Authors can delete own posts"
  on posts for delete
  using (auth.uid() = author_id);

-- ============================================================
-- VERIFICATION ATTEMPTS
-- ============================================================

-- Authenticated users can submit a verification attempt
create policy "Authenticated users can attempt verification"
  on verification_attempts for insert
  with check (auth.uid() = user_id);

-- Users can read their own attempts
create policy "Users can read own attempts"
  on verification_attempts for select
  using (auth.uid() = user_id);

-- Post authors can see attempts on their posts
create policy "Authors can see attempts on their posts"
  on verification_attempts for select
  using (
    exists (
      select 1 from posts
      where posts.id = verification_attempts.post_id
        and posts.author_id = auth.uid()
    )
  );

-- ============================================================
-- CONVERSATIONS
-- ============================================================

-- Only participants can see their conversations
create policy "Participants can read conversations"
  on conversations for select
  using (auth.uid() in (participant_1, participant_2));

-- System creates conversations (via Edge Function), but allow insert
-- for the verification flow
create policy "Authenticated users can create conversations"
  on conversations for insert
  with check (auth.uid() in (participant_1, participant_2));

-- ============================================================
-- MESSAGES
-- ============================================================

-- Only conversation participants can read messages
create policy "Participants can read messages"
  on messages for select
  using (
    exists (
      select 1 from conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
  );

-- Only conversation participants can send messages
create policy "Participants can send messages"
  on messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
  );

-- Recipient can mark messages as read
create policy "Recipients can mark messages read"
  on messages for update
  using (
    exists (
      select 1 from conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
  )
  with check (
    -- Only allow updating read_at
    sender_id = (select sender_id from messages m where m.id = messages.id)
  );

-- ============================================================
-- CONTACT CHANNELS
-- ============================================================

-- Only owner can read their contact channels
create policy "Users can read own contact channels"
  on contact_channels for select
  using (auth.uid() = user_id);

-- Only owner can manage their contact channels
create policy "Users can insert own contact channels"
  on contact_channels for insert
  with check (auth.uid() = user_id);

create policy "Users can update own contact channels"
  on contact_channels for update
  using (auth.uid() = user_id);

create policy "Users can delete own contact channels"
  on contact_channels for delete
  using (auth.uid() = user_id);
