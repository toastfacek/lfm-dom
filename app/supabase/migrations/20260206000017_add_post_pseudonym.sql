-- Add per-post pseudonym so posters can use a contextual alias
alter table public.posts
  add column if not exists pseudonym text;

-- Keep pseudonyms non-empty and reasonably short when provided.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'posts_pseudonym_check'
      and conrelid = 'public.posts'::regclass
  ) then
    alter table public.posts
      add constraint posts_pseudonym_check
      check (
        pseudonym is null
        or char_length(btrim(pseudonym)) between 1 and 80
      );
  end if;
end;
$$;

-- Include pseudonym in keyword indexing.
create or replace function public.posts_search_vector_trigger() returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.location_name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.content, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.header, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.pseudonym, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.transit_line, '')), 'C');
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_posts_search_vector on public.posts;
create trigger trg_posts_search_vector
  before insert or update of content, location_name, header, pseudonym, transit_line
  on public.posts
  for each row
  execute function public.posts_search_vector_trigger();

-- Recreate public view so clients can read pseudonym safely.
drop view if exists public.public_posts;
create view public.public_posts as
  select
    id,
    author_id,
    created_at,
    expires_at,
    content,
    pseudonym,
    header,
    seeking,
    location_name,
    location_point,
    post_type,
    transit_mode,
    transit_line,
    transit_color,
    bus_number,
    borough,
    rail_station,
    airport_code,
    flight_number,
    verification_question,
    is_expired
  from public.posts;
