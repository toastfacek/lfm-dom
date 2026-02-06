-- Harden conversation creation so responders cannot self-open chats.
-- Only the post author (participant_1) can create a conversation, and only
-- after marking that responder's verification attempt as matched.

drop policy if exists "Authenticated users can create conversations" on public.conversations;

create policy "Post authors can create matched conversations"
  on public.conversations
  for insert
  with check (
    auth.uid() = participant_1
    and exists (
      select 1
      from public.posts
      where posts.id = conversations.post_id
        and posts.author_id = auth.uid()
    )
    and exists (
      select 1
      from public.verification_attempts
      where verification_attempts.post_id = conversations.post_id
        and verification_attempts.user_id = conversations.participant_2
        and verification_attempts.status = 'matched'
    )
  );
