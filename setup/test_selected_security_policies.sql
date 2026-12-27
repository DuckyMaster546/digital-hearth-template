-- Read-only check of the couple-only access rules.
-- Run in the Supabase SQL editor after 01_schema.sql and 02_storage.sql.
-- Lists every policy on the shared tables and the photos bucket, and flags
-- any policy that does not check public.is_hearth_member().
-- A passing result has zero rows.
select schemaname, tablename, policyname, cmd, qual, with_check
from pg_policies
where (
    (schemaname = 'public' and tablename in (
      'plans', 'strips', 'timeline_events', 'settings', 'archive_sites', 'profiles',
      'songs', 'letters', 'surprise_events', 'events', 'game_results', 'memories',
      'user_roles', 'places', 'countdowns'))
    or (schemaname = 'storage' and tablename = 'objects' and policyname like 'photos member%')
  )
  and coalesce(qual, '') || ' ' || coalesce(with_check, '') not like '%is_hearth_member%'
order by schemaname, tablename, policyname;
