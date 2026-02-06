-- Per-user inbound message hide ("soft delete for recipient only").
-- Hidden messages remain visible to sender and are filtered in client queries.

create table if not exists public.message_hidden_users (
  message_id uuid not null references public.messages(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (message_id, user_id)
);

create index if not exists idx_message_hidden_users_user
  on public.message_hidden_users (user_id, hidden_at desc);

alter table public.message_hidden_users enable row level security;

drop policy if exists "Users can read own hidden messages" on public.message_hidden_users;
create policy "Users can read own hidden messages"
  on public.message_hidden_users
  for select
  using (auth.uid() = user_id);

drop policy if exists "Recipients can hide inbound messages" on public.message_hidden_users;
create policy "Recipients can hide inbound messages"
  on public.message_hidden_users
  for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1
      from public.messages m
      join public.conversations c on c.id = m.conversation_id
      where m.id = message_hidden_users.message_id
        and auth.uid() in (c.participant_1, c.participant_2)
        and auth.uid() <> m.sender_id
    )
  );

drop policy if exists "Users can unhide own messages" on public.message_hidden_users;
create policy "Users can unhide own messages"
  on public.message_hidden_users
  for delete
  using (auth.uid() = user_id);
