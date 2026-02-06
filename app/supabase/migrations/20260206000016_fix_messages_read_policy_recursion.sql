-- Fix recursive RLS evaluation on messages UPDATE policy.
-- Previous policy queried public.messages inside WITH CHECK, which can trigger
-- "infinite recursion detected in policy for relation messages" on update.

drop policy if exists "Recipients can mark messages read" on public.messages;

create policy "Recipients can mark messages read"
  on public.messages
  for update
  using (
    exists (
      select 1
      from public.conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
    and auth.uid() <> sender_id
  )
  with check (
    exists (
      select 1
      from public.conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
    and auth.uid() <> sender_id
    and read_at is not null
  );
