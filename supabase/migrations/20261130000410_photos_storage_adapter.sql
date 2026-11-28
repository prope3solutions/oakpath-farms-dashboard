-- Supabase Storage adapter for record photos: a PRIVATE "photos" bucket.
-- Supabase-specific (storage schema), kept apart like the other adapters.
--
-- Files go in farms/<farm id>/<uuid>.jpg. Anyone in that farm may upload
-- there. Reading (needed to make a short-lived link) is for the farm's owners
-- and managers, and for the person who uploaded the photo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5 * 1024 * 1024, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- True when the text is the id of a farm the current user belongs to.
create or replace function app.member_of_farm_text(p_farm text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_farm is null or p_farm !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return app.is_member(p_farm::uuid);
end
$$;

create or replace function app.manager_of_farm_text(p_farm text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_farm is null or p_farm !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return false;
  end if;
  return app.is_manager(p_farm::uuid);
end
$$;

create policy photos_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'photos'
    and name ~ '^farms/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'
    and app.member_of_farm_text(split_part(name, '/', 2))
  );

create policy photos_read on storage.objects for select to authenticated
  using (
    bucket_id = 'photos'
    and (app.manager_of_farm_text(split_part(name, '/', 2))
         or (owner_id = app.current_user_id()::text and app.member_of_farm_text(split_part(name, '/', 2))))
  );
