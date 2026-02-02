create table verification_attempts (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  answer_given text not null,
  was_correct boolean not null,
  attempted_at timestamptz not null default now(),

  -- One attempt per user per post — prevents brute-forcing
  unique (post_id, user_id)
);

create index idx_verification_post on verification_attempts (post_id);
create index idx_verification_user on verification_attempts (user_id);
