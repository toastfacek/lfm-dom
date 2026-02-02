create table users (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  display_name text,
  avatar_url text,
  seeking text check (seeking in ('male', 'female', 'all')),
  is_anonymous boolean not null default true,
  posts_this_week int not null default 0,
  week_reset_at timestamptz not null default now(),
  subscription_tier text not null default 'free' check (subscription_tier in ('free', 'premium'))
);

create index idx_users_created_at on users (created_at);
