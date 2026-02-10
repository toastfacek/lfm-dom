-- Ensure public views execute with the querying user's permissions.
-- This prevents view-owner privilege escalation and keeps RLS evaluation user-scoped.
alter view if exists public.public_posts
  set (security_invoker = true);

alter view if exists public.public_post_comments
  set (security_invoker = true);
