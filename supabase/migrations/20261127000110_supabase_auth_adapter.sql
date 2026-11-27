-- Supabase adapter: the only migration that touches Supabase's `auth` schema.
--
-- When someone signs up, copy them into public.profiles. If the auth provider
-- is ever swapped, replace this file with the equivalent hook for the new
-- provider. Nothing else in the schema refers to `auth`.

create or replace function app.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end
$$;

create trigger on_auth_user_created
  after insert or update of email on auth.users
  for each row execute function app.handle_new_auth_user();
