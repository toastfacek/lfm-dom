-- Keep semantic ranking, but allow keyword fallback when embeddings are missing
-- (or temporarily unavailable during query embedding).
create or replace function public.search_posts(
  query_embedding vector(512) default null,
  query_text text default '',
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
declare
  query_ts tsquery;
  normalized_max_distance int := greatest(coalesce(max_distance_m, 10000), 1);
  normalized_match_count int := greatest(coalesce(match_count, 20), 1);
begin
  query_ts := plainto_tsquery('english', coalesce(query_text, ''));

  return query
  with scored as (
    select
      p.id,
      case
        when query_embedding is not null and p.embedding is not null
          then (1 - (p.embedding <=> query_embedding))
        else null
      end as vector_score,
      coalesce(ts_rank(p.search_vector, query_ts), 0)::float as text_score,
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
  ),
  filtered as (
    select *
    from scored
    where
      (
        vector_score is not null
        and vector_score > similarity_threshold
      )
      or text_score > 0
  ),
  ranked as (
    select
      filtered.id,
      (
        case
          when filtered.vector_score is not null
            then (0.65 * filtered.vector_score) + (0.25 * filtered.text_score)
          else (0.90 * filtered.text_score)
        end
        +
        0.10 * coalesce(
          greatest(0, 1 - (filtered.distance_m / normalized_max_distance::float)),
          0
        )
      )::float as similarity,
      filtered.distance_m
    from filtered
  )
  select
    ranked.id,
    ranked.similarity
  from ranked
  where ranked.distance_m is null
    or ranked.distance_m <= normalized_max_distance
  order by ranked.similarity desc
  limit normalized_match_count;
end;
$$;
