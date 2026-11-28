-- Photos on records: an animal record, an expense receipt, a vaccine dose.
--
-- The file lives in private storage (see the storage part below). This table
-- says which record a photo belongs to, so the app can show it there.

create table public.attachments (
  id           uuid primary key default gen_random_uuid(),
  farm_id      uuid not null references public.farms (id),
  record_type  text not null check (record_type in ('livestock_record', 'expense', 'health_dose', 'task', 'field_log')),
  record_id    uuid not null,
  path         text not null check (path ~ '^farms/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|jpeg|png|webp)$'),
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) default app.current_user_id(),
  deleted_at   timestamptz,
  -- The file must sit in this farm's own folder.
  check (split_part(path, '/', 2) = farm_id::text)
);
create index attachments_record_idx on public.attachments (farm_id, record_type, record_id) where deleted_at is null;

alter table public.attachments enable row level security;
revoke all on public.attachments from anon, authenticated;
grant select, insert on public.attachments to authenticated;
grant update (deleted_at) on public.attachments to authenticated;

-- Like other entries: staff add and see their own; owners and managers see all.
create policy attachments_select on public.attachments for select to authenticated
  using (app.is_manager(farm_id)
         or (app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null));
create policy attachments_insert on public.attachments for insert to authenticated
  with check (app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null);
create policy attachments_update on public.attachments for update to authenticated
  using (app.is_manager(farm_id))
  with check (app.is_manager(farm_id));

create trigger audit after update or delete on public.attachments
  for each row execute function app.audit_row('farm_id');
