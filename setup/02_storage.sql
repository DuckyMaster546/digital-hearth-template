-- ======================================================================
-- Digital Hearth — 02_storage.sql
-- Creates the private "photos" bucket and limits it to the two hearth
-- accounts (anyone listed in public.user_roles).
-- Run this after setup/01_schema.sql, in the Supabase SQL editor.
-- Safe to re-run.
-- ======================================================================

insert into storage.buckets (id, name, public)
values ('photos', 'photos', false)
on conflict (id) do update set public = false;

drop policy if exists "photos member read"   on storage.objects;
drop policy if exists "photos member upload" on storage.objects;
drop policy if exists "photos member update" on storage.objects;
drop policy if exists "photos member delete" on storage.objects;

create policy "photos member read" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and public.is_hearth_member());

create policy "photos member upload" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and public.is_hearth_member());

create policy "photos member update" on storage.objects
  for update to authenticated
  using (bucket_id = 'photos' and public.is_hearth_member())
  with check (bucket_id = 'photos' and public.is_hearth_member());

create policy "photos member delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and public.is_hearth_member());
