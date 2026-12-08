ALTER FUNCTION public.posts_search_vector_trigger() SET search_path = pg_catalog;
ALTER FUNCTION public.posts_set_expires_at() SET search_path = pg_catalog;

DO $$
BEGIN
  IF to_regprocedure('public.users_apply_username_defaults()') IS NOT NULL THEN
    ALTER FUNCTION public.users_apply_username_defaults() SET search_path = pg_catalog;
  END IF;

  IF to_regprocedure('public.set_post_comment_updated_at()') IS NOT NULL THEN
    ALTER FUNCTION public.set_post_comment_updated_at() SET search_path = pg_catalog;
  END IF;

  IF to_regprocedure('public.validate_post_comment_parent()') IS NOT NULL THEN
    ALTER FUNCTION public.validate_post_comment_parent() SET search_path = pg_catalog;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.search_posts(
  query_embedding extensions.vector,
  query_text text,
  match_count integer DEFAULT 20,
  similarity_threshold double precision DEFAULT 0.3
)
RETURNS TABLE(id uuid, similarity double precision)
LANGUAGE plpgsql
SET search_path = extensions, pg_catalog
AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    (
      0.7 * (1 - (p.embedding <=> query_embedding)) +
      0.3 * coalesce(ts_rank(p.search_vector, plainto_tsquery('english', query_text)), 0)
    )::float AS similarity
  FROM public.posts p
  WHERE p.is_expired = false
    AND p.embedding IS NOT NULL
    AND (1 - (p.embedding <=> query_embedding)) > similarity_threshold
  ORDER BY similarity DESC
  LIMIT match_count;
END;
$$;

ALTER FUNCTION public.search_posts(
  extensions.vector,
  text,
  integer,
  double precision,
  double precision,
  double precision,
  integer
) SET search_path = extensions, public, pg_catalog;
