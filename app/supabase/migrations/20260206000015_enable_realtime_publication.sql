-- Ensure core social tables are included in realtime publication.
-- Some hosted environments may already include these; handle idempotently.

do $$
begin
  begin
    alter publication supabase_realtime add table public.posts;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.conversations;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.messages;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;

  begin
    alter publication supabase_realtime add table public.verification_attempts;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
end
$$;
