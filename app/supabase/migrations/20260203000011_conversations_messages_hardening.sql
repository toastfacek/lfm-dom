-- Deactivate duplicate active conversations per post/responder (keep newest active)
with ranked as (
  select
    id,
    row_number() over (
      partition by post_id, participant_2
      order by created_at desc, id desc
    ) as rn
  from public.conversations
)
update public.conversations c
set is_active = false
from ranked r
where c.id = r.id
  and r.rn > 1
  and c.is_active = true;

-- Enforce one active conversation per post/responder
create unique index if not exists conversations_unique_active_responder
  on public.conversations (post_id, participant_2)
  where is_active;

-- Tighten messages update policy to read_at only by recipients
DROP POLICY IF EXISTS "Recipients can mark messages read" ON public.messages;

CREATE POLICY "Recipients can mark messages read"
  ON public.messages
  FOR UPDATE
  USING (
    exists (
      select 1 from public.conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
  )
  WITH CHECK (
    exists (
      select 1 from public.conversations
      where conversations.id = messages.conversation_id
        and auth.uid() in (conversations.participant_1, conversations.participant_2)
    )
    and auth.uid() <> (select m.sender_id from public.messages m where m.id = messages.id)
    and sender_id = (select m.sender_id from public.messages m where m.id = messages.id)
    and conversation_id = (select m.conversation_id from public.messages m where m.id = messages.id)
    and content = (select m.content from public.messages m where m.id = messages.id)
    and content_type = (select m.content_type from public.messages m where m.id = messages.id)
    and read_at is not null
    and (
      (select m.read_at from public.messages m where m.id = messages.id) is null
      or read_at >= (select m.read_at from public.messages m where m.id = messages.id)
    )
  );
