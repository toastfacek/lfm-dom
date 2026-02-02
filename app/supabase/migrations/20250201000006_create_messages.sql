create table messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  sender_id uuid not null references users(id) on delete cascade,
  content text not null,
  content_type text not null default 'text' check (content_type in ('text', 'image', 'contact_share')),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index idx_messages_conversation on messages (conversation_id, created_at);
create index idx_messages_sender on messages (sender_id);
create index idx_messages_unread on messages (conversation_id) where read_at is null;
