-- Supabase Storage adapter: the "logos" bucket and who may upload to it.
--
-- Supabase-specific (storage schema), kept in its own file like the auth
-- adapter so a move away from Supabase touches this file and lib/storage only.
--
-- Logos are public images (they appear on sign-in screens and in emails), so
-- the bucket is public for reading. Uploads are limited by path:
--   requests/<uuid>.<ext>          anyone, from the Book a demo form
--   farms/<farm id>/<uuid>.<ext>   that farm's owners, from Farm settings
-- No updates or deletes: a new logo is a new file.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2 * 1024 * 1024, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- True when the text is a farm id the current user owns. Never errors on bad text.
create or replace function app.owns_farm_text(p_farm text)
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
  return app.is_owner(p_farm::uuid);
end
$$;

create policy logos_request_upload on storage.objects for insert to anon, authenticated
  with check (
    bucket_id = 'logos'
    and name ~ '^requests/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$'
  );

create policy logos_farm_upload on storage.objects for insert to authenticated
  with check (
    bucket_id = 'logos'
    and name ~ '^farms/[0-9a-f-]{36}/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$'
    and app.owns_farm_text(split_part(name, '/', 2))
  );
