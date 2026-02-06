-- Add reviewer-driven matching status to verification attempts
alter table public.verification_attempts
  add column if not exists status text not null default 'pending'
    check (status in ('pending', 'matched', 'rejected')),
  add column if not exists matched_at timestamptz;

create index if not exists idx_verification_attempts_status
  on public.verification_attempts (status, attempted_at desc);

-- Backfill historical attempts that already have active conversations
update public.verification_attempts va
set
  status = 'matched',
  matched_at = coalesce(va.matched_at, now())
where exists (
  select 1
  from public.conversations c
  where c.post_id = va.post_id
    and c.participant_2 = va.user_id
    and c.is_active = true
);

-- Allow post authors to mark attempts as matched/rejected
drop policy if exists "Authors can update attempts on their posts" on public.verification_attempts;

create policy "Authors can update attempts on their posts"
  on public.verification_attempts
  for update
  using (
    exists (
      select 1
      from public.posts
      where posts.id = verification_attempts.post_id
        and posts.author_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.posts
      where posts.id = verification_attempts.post_id
        and posts.author_id = auth.uid()
    )
  );
