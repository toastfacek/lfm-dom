-- Pivot foundation:
-- 1) Require globally unique lowercase usernames.
-- 2) Add Reddit-style threaded comments with optional image/link support.

-- ---------------------------------------------------------------------------
-- Users: usernames
-- ---------------------------------------------------------------------------
alter table public.users
  add column if not exists username text;

-- Backfill deterministic usernames for existing rows.
update public.users
set username = lower(regexp_replace(coalesce(nullif(btrim(display_name), ''), ''), '[^a-zA-Z0-9_]+', '_', 'g'))
where username is null
   or btrim(username) = '';

update public.users
set username = concat('user_', left(replace(id::text, '-', ''), 10))
where username is null
   or btrim(username) = ''
   or username !~ '^[a-z0-9_]{3,32}$';

-- Guarantee uniqueness even when backfilled names collide.
with duplicated as (
  select
    id,
    username,
    row_number() over (partition by username order by created_at, id) as rn
  from public.users
)
update public.users u
set username = concat(
  left(u.username, 20),
  '_',
  left(replace(u.id::text, '-', ''), 11)
)
from duplicated d
where u.id = d.id
  and d.rn > 1;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'users_username_format_check'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_username_format_check
      check (username ~ '^[a-z0-9_]{3,32}$');
  end if;
end;
$$;

create unique index if not exists idx_users_username_unique
  on public.users (lower(username));

alter table public.users
  alter column username set not null;

-- Normalize usernames on write and provide a fallback when omitted.
create or replace function public.users_apply_username_defaults()
returns trigger
language plpgsql
as $$
declare
  cleaned text;
begin
  cleaned := lower(regexp_replace(coalesce(new.username, ''), '[^a-zA-Z0-9_]+', '_', 'g'));
  cleaned := trim(both '_' from cleaned);

  if cleaned is null or cleaned = '' then
    cleaned := concat('user_', left(replace(new.id::text, '-', ''), 10));
  end if;

  if char_length(cleaned) < 3 then
    cleaned := cleaned || repeat('0', 3 - char_length(cleaned));
  end if;

  new.username := left(cleaned, 32);
  return new;
end;
$$;

drop trigger if exists trg_users_apply_username_defaults on public.users;
create trigger trg_users_apply_username_defaults
  before insert or update of username
  on public.users
  for each row
  execute function public.users_apply_username_defaults();

-- ---------------------------------------------------------------------------
-- Comments
-- ---------------------------------------------------------------------------
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  parent_comment_id uuid references public.post_comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  link_url text,
  deleted_at timestamptz,
  constraint post_comments_link_url_check
    check (link_url is null or link_url ~* '^https?://')
);

create index if not exists idx_post_comments_post_created
  on public.post_comments (post_id, created_at asc);

create index if not exists idx_post_comments_parent
  on public.post_comments (parent_comment_id);

create index if not exists idx_post_comments_author
  on public.post_comments (author_id, created_at desc);

-- Keep updated_at current.
create or replace function public.set_post_comment_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_post_comments_updated_at on public.post_comments;
create trigger trg_post_comments_updated_at
  before update on public.post_comments
  for each row
  execute function public.set_post_comment_updated_at();

-- Prevent replying to a comment from a different post.
create or replace function public.validate_post_comment_parent()
returns trigger
language plpgsql
as $$
declare
  parent_post_id uuid;
begin
  if new.parent_comment_id is null then
    return new;
  end if;

  select c.post_id
  into parent_post_id
  from public.post_comments c
  where c.id = new.parent_comment_id;

  if parent_post_id is null then
    raise exception 'Parent comment does not exist';
  end if;

  if parent_post_id <> new.post_id then
    raise exception 'Parent comment must belong to the same post';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_post_comments_validate_parent on public.post_comments;
create trigger trg_post_comments_validate_parent
  before insert or update of post_id, parent_comment_id
  on public.post_comments
  for each row
  execute function public.validate_post_comment_parent();

-- Optional media attachment(s) per comment, currently image URLs.
create table if not exists public.post_comment_media (
  id uuid primary key default gen_random_uuid(),
  comment_id uuid not null references public.post_comments(id) on delete cascade,
  created_at timestamptz not null default now(),
  media_type text not null default 'image' check (media_type in ('image')),
  public_url text not null check (public_url ~* '^https?://'),
  width int,
  height int
);

create index if not exists idx_post_comment_media_comment
  on public.post_comment_media (comment_id, created_at asc);

-- ---------------------------------------------------------------------------
-- Public views
-- ---------------------------------------------------------------------------
drop view if exists public.public_posts;
create view public.public_posts as
  select
    p.id,
    p.author_id,
    u.username as author_username,
    p.created_at,
    p.expires_at,
    p.content,
    p.pseudonym,
    p.header,
    p.seeking,
    p.location_name,
    p.location_point,
    p.post_type,
    p.transit_mode,
    p.transit_line,
    p.transit_color,
    p.bus_number,
    p.borough,
    p.rail_station,
    p.airport_code,
    p.flight_number,
    p.verification_question,
    p.is_expired
  from public.posts p
  join public.users u on u.id = p.author_id;

drop view if exists public.public_post_comments;
create view public.public_post_comments as
  select
    c.id,
    c.post_id,
    c.parent_comment_id,
    c.author_id,
    u.username as author_username,
    c.body,
    c.link_url,
    c.created_at,
    c.updated_at,
    coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'media_type', m.media_type,
          'public_url', m.public_url,
          'width', m.width,
          'height', m.height
        )
        order by m.created_at asc
      ) filter (where m.id is not null),
      '[]'::jsonb
    ) as media
  from public.post_comments c
  join public.users u on u.id = c.author_id
  left join public.post_comment_media m on m.comment_id = c.id
  where c.deleted_at is null
  group by
    c.id,
    c.post_id,
    c.parent_comment_id,
    c.author_id,
    u.username,
    c.body,
    c.link_url,
    c.created_at,
    c.updated_at;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.post_comments enable row level security;
alter table public.post_comment_media enable row level security;

drop policy if exists "Post comments are publicly readable" on public.post_comments;
create policy "Post comments are publicly readable"
  on public.post_comments
  for select
  using (deleted_at is null);

drop policy if exists "Authenticated users can create comments" on public.post_comments;
create policy "Authenticated users can create comments"
  on public.post_comments
  for insert
  with check (
    auth.uid() = author_id
    and exists (
      select 1 from public.posts p where p.id = post_comments.post_id
    )
  );

drop policy if exists "Comment authors can update own comments" on public.post_comments;
create policy "Comment authors can update own comments"
  on public.post_comments
  for update
  using (auth.uid() = author_id)
  with check (auth.uid() = author_id);

drop policy if exists "Comment authors can delete own comments" on public.post_comments;
create policy "Comment authors can delete own comments"
  on public.post_comments
  for delete
  using (auth.uid() = author_id);

drop policy if exists "Comment media is publicly readable" on public.post_comment_media;
create policy "Comment media is publicly readable"
  on public.post_comment_media
  for select
  using (true);

drop policy if exists "Comment authors can add media" on public.post_comment_media;
create policy "Comment authors can add media"
  on public.post_comment_media
  for insert
  with check (
    exists (
      select 1
      from public.post_comments c
      where c.id = post_comment_media.comment_id
        and c.author_id = auth.uid()
    )
  );

drop policy if exists "Comment authors can update media" on public.post_comment_media;
create policy "Comment authors can update media"
  on public.post_comment_media
  for update
  using (
    exists (
      select 1
      from public.post_comments c
      where c.id = post_comment_media.comment_id
        and c.author_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.post_comments c
      where c.id = post_comment_media.comment_id
        and c.author_id = auth.uid()
    )
  );

drop policy if exists "Comment authors can delete media" on public.post_comment_media;
create policy "Comment authors can delete media"
  on public.post_comment_media
  for delete
  using (
    exists (
      select 1
      from public.post_comments c
      where c.id = post_comment_media.comment_id
        and c.author_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Realtime publication
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    alter publication supabase_realtime add table public.post_comments;
  exception
    when duplicate_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.post_comment_media;
  exception
    when duplicate_object then null;
  end;
end;
$$;
