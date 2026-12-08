REVOKE ALL ON TABLE
  public.contact_channels,
  public.conversations,
  public.messages,
  public.message_hidden_users,
  public.verification_attempts
FROM anon;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.users,
  public.posts,
  public.public_posts
FROM anon;

DO $$
BEGIN
  IF to_regclass('public.post_comments') IS NOT NULL THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.post_comments FROM anon;
  END IF;

  IF to_regclass('public.post_comment_media') IS NOT NULL THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.post_comment_media FROM anon;
  END IF;

  IF to_regclass('public.public_post_comments') IS NOT NULL THEN
    REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.public_post_comments FROM anon;
  END IF;
END;
$$;

REVOKE SELECT ON TABLE public.posts FROM anon, authenticated;
GRANT SELECT (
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
  search_vector,
  is_expired
) ON TABLE public.posts TO anon, authenticated;
