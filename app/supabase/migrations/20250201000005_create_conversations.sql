create table conversations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  participant_1 uuid not null references users(id) on delete cascade, -- post author
  participant_2 uuid not null references users(id) on delete cascade, -- claimer (passed verification)
  created_at timestamptz not null default now(),
  is_active boolean not null default true
);

create index idx_conversations_p1 on conversations (participant_1);
create index idx_conversations_p2 on conversations (participant_2);
create index idx_conversations_post on conversations (post_id);
