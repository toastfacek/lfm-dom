-- Enable pgvector
create extension if not exists vector;

-- Add 512-dim embedding column
alter table posts add column embedding vector(512);

-- HNSW index for approximate nearest-neighbor (cosine distance)
create index idx_posts_embedding on posts using hnsw (embedding vector_cosine_ops)
  with (m = 16, ef_construction = 64);

-- Hybrid search function: vector similarity + tsvector relevance
create or replace function search_posts(
  query_embedding vector(512),
  query_text text,
  match_count int default 20,
  similarity_threshold float default 0.3
)
returns table (
  id uuid,
  similarity float
)
language plpgsql
as $$
begin
  return query
  select
    p.id,
    (
      0.7 * (1 - (p.embedding <=> query_embedding)) +
      0.3 * coalesce(ts_rank(p.search_vector, plainto_tsquery('english', query_text)), 0)
    )::float as similarity
  from posts p
  where p.is_expired = false
    and p.embedding is not null
    and (1 - (p.embedding <=> query_embedding)) > similarity_threshold
  order by similarity desc
  limit match_count;
end;
$$;

-- Recreate public_posts view to exclude embedding and verification_answer_hash
-- DROP required because CREATE OR REPLACE cannot remove columns from an existing view
drop view if exists public_posts;
create view public_posts as
  select
    id, author_id, created_at, expires_at, content, header,
    seeking, location_name, location_point, post_type,
    transit_mode, transit_line, transit_color, bus_number,
    borough, rail_station, airport_code, flight_number,
    verification_question, is_expired
  from posts;
