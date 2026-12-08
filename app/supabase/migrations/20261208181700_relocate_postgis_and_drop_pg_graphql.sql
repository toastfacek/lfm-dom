-- Disable unused GraphQL extension (clears pg_graphql_*_table_exposed warnings)
DROP EXTENSION IF EXISTS pg_graphql;

-- Relocate PostGIS from public -> extensions with lossless coordinate backup
-- (clears rls_disabled_in_public on spatial_ref_sys, extension_in_public, and st_estimatedextent warnings)
DO $$
DECLARE
  postgis_in_public boolean;
  has_username_col boolean;
  expected_count int;
  actual_count int;
BEGIN
  SELECT EXISTS (
    SELECT 1
    FROM pg_extension e
    JOIN pg_namespace n ON n.oid = e.extnamespace
    WHERE e.extname = 'postgis' AND n.nspname = 'public'
  ) INTO postgis_in_public;

  IF postgis_in_public THEN
    CREATE TEMP TABLE _post_location_backup ON COMMIT DROP AS
    SELECT id, public.st_asewkt(location_point) AS ewkt
    FROM public.posts
    WHERE location_point IS NOT NULL;

    DROP VIEW IF EXISTS public.public_posts;
    DROP INDEX IF EXISTS public.idx_posts_location;
    ALTER TABLE public.posts DROP COLUMN location_point;

    DROP EXTENSION postgis;
    CREATE EXTENSION postgis WITH SCHEMA extensions;

    ALTER TABLE public.posts ADD COLUMN location_point extensions.geography(Point, 4326);
    GRANT SELECT (location_point) ON TABLE public.posts TO anon, authenticated;

    UPDATE public.posts p
    SET location_point = extensions.st_geogfromtext(b.ewkt)
    FROM _post_location_backup b
    WHERE p.id = b.id;

    SELECT count(*) INTO expected_count FROM _post_location_backup;
    SELECT count(*) INTO actual_count FROM public.posts WHERE location_point IS NOT NULL;
    IF actual_count <> expected_count THEN
      RAISE EXCEPTION 'PostGIS location_point restore mismatch: expected %, got %', expected_count, actual_count;
    END IF;

    CREATE INDEX idx_posts_location ON public.posts USING gist (location_point);

    SELECT EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = 'username'
    ) INTO has_username_col;

    IF has_username_col THEN
      EXECUTE $view$
        CREATE VIEW public.public_posts
        WITH (security_invoker = true) AS
          SELECT
            p.id,
            p.author_id,
            u.username AS author_username,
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
          FROM public.posts p
          JOIN public.users u ON u.id = p.author_id;
      $view$;
    ELSE
      EXECUTE $view$
        CREATE VIEW public.public_posts
        WITH (security_invoker = true) AS
          SELECT
            p.id,
            p.author_id,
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
          FROM public.posts p;
      $view$;
    END IF;

    GRANT SELECT ON public.public_posts TO anon, authenticated, service_role;
  END IF;
END;
$$;

-- Tighten 7-arg search_posts search_path now that PostGIS lives in extensions
ALTER FUNCTION public.search_posts(
  extensions.vector,
  text,
  integer,
  double precision,
  double precision,
  double precision,
  integer
) SET search_path = extensions, pg_catalog;
