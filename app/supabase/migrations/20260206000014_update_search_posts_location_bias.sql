-- Upgrade hybrid search function to support optional location bias/radius.
-- This keeps semantic + keyword ranking while adding a small distance bonus.

create or replace function public.search_posts(
  query_embedding vector(512),
  query_text text,
  match_count int default 20,
  similarity_threshold float default 0.3,
  query_lat double precision default null,
  query_lng double precision default null,
  max_distance_m int default 10000
)
returns table (
  id uuid,
  similarity float
)
language plpgsql
as $$
begin
  return query
  with ranked as (
    select
      p.id,
      (1 - (p.embedding <=> query_embedding)) as vector_score,
      coalesce(ts_rank(p.search_vector, plainto_tsquery('english', query_text)), 0) as text_score,
      case
        when query_lat is not null and query_lng is not null and p.location_point is not null
          then st_distance(
            p.location_point,
            st_setsrid(st_makepoint(query_lng, query_lat), 4326)::geography
          )
        else null
      end as distance_m
    from public.posts p
    where p.is_expired = false
      and p.embedding is not null
      and (1 - (p.embedding <=> query_embedding)) > similarity_threshold
  )
  select
    ranked.id,
    (
      0.65 * ranked.vector_score +
      0.25 * ranked.text_score +
      0.10 * coalesce(
        greatest(0, 1 - (ranked.distance_m / greatest(max_distance_m, 1)::float)),
        0
      )
    )::float as similarity
  from ranked
  where ranked.distance_m is null
    or ranked.distance_m <= max_distance_m
  order by similarity desc
  limit match_count;
end;
$$;
