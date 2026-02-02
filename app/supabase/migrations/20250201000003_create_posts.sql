create table posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz,
  content text not null check (char_length(content) <= 500),
  header text,
  seeking text not null check (seeking in ('male', 'female')),
  location_name text,
  location_point geography(Point, 4326),
  post_type text not null check (post_type in ('location', 'transit')),
  transit_mode text check (transit_mode in ('subway', 'bus', 'rail', 'plane')),
  transit_line text,
  transit_color text,
  bus_number text,
  borough text,
  rail_station text,
  airport_code text check (airport_code in ('LGA', 'JFK', 'EWR')),
  flight_number text,
  verification_question text,
  verification_answer_hash text,
  search_vector tsvector,
  is_expired boolean not null default false
);

-- Geospatial index for location queries (nearby posts, bounding box)
create index idx_posts_location on posts using gist (location_point);

-- Full-text search index
create index idx_posts_search on posts using gin (search_vector);

-- Composite index for transit browsing
create index idx_posts_type_transit on posts (post_type, transit_mode);

-- Author lookup and expiry filtering
create index idx_posts_author on posts (author_id);
create index idx_posts_expires on posts (expires_at) where not is_expired;
create index idx_posts_created on posts (created_at desc);

-- Auto-populate search_vector on insert/update
create or replace function posts_search_vector_trigger() returns trigger as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.location_name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.content, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.header, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.transit_line, '')), 'C');
  return new;
end;
$$ language plpgsql;

create trigger trg_posts_search_vector
  before insert or update of content, location_name, header, transit_line
  on posts
  for each row
  execute function posts_search_vector_trigger();

-- Auto-set expires_at to 3 days after creation
create or replace function posts_set_expires_at() returns trigger as $$
begin
  if new.expires_at is null then
    new.expires_at := new.created_at + interval '3 days';
  end if;
  return new;
end;
$$ language plpgsql;

create trigger trg_posts_set_expires
  before insert on posts
  for each row
  execute function posts_set_expires_at();
