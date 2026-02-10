-- Supabase Security Advisor flags extension tables in exposed schemas
-- when RLS is disabled. Keep this PostGIS reference table readable.
do $$
begin
  if to_regclass('public.spatial_ref_sys') is not null then
    begin
      alter table public.spatial_ref_sys
        enable row level security;

      drop policy if exists "spatial_ref_sys is publicly readable"
        on public.spatial_ref_sys;

      create policy "spatial_ref_sys is publicly readable"
        on public.spatial_ref_sys
        for select
        to anon, authenticated
        using (true);
    exception
      when insufficient_privilege then
        raise notice 'Skipping RLS on public.spatial_ref_sys: migration role is not table owner.';
    end;
  end if;
end;
$$;
