-- Row-level security, guards, audit log, and the farm / invite functions.
--
-- Roles per farm (from public.memberships):
--   owner    everything in the farm, plus staff and invites
--   manager  read and edit everything in the farm
--   worker   read the lists needed to log work (items, products, fields,
--            livestock, their tasks); add entries; see only their own entries
--
-- Nobody can hard delete. Removing a row means setting deleted_at, which the
-- audit trigger records.

-- ---------------------------------------------------------------------------
-- Membership helpers. SECURITY DEFINER so policies on memberships itself can
-- call them without recursing into memberships' own policies.
-- ---------------------------------------------------------------------------
create or replace function app.member_role(p_farm uuid)
returns public.farm_role
language sql
stable
security definer
set search_path = ''
as $$
  select m.role
  from public.memberships m
  join public.farms f on f.id = m.farm_id
  where m.farm_id = p_farm
    and m.user_id = app.current_user_id()
    and m.deleted_at is null
    and f.deleted_at is null
$$;

create or replace function app.is_member(p_farm uuid)
returns boolean language sql stable
as $$ select app.member_role(p_farm) is not null $$;

create or replace function app.is_manager(p_farm uuid)
returns boolean language sql stable
as $$ select coalesce(app.member_role(p_farm) in ('owner', 'manager'), false) $$;

create or replace function app.is_owner(p_farm uuid)
returns boolean language sql stable
as $$ select coalesce(app.member_role(p_farm) = 'owner', false) $$;

-- True when the current user is an owner/manager of a farm that the given
-- person belongs to (so managers can see their staff's names).
create or replace function app.manages_person(p_person uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships staff
    where staff.user_id = p_person
      and staff.deleted_at is null
      and app.is_manager(staff.farm_id)
  )
$$;

grant usage on schema app to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges. RLS decides which rows; these grants decide which verbs.
-- No DELETE for anyone, and anonymous visitors get nothing.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

grant select on public.farms to authenticated;
grant update (name, logo_url, color_primary, color_accent, timezone) on public.farms to authenticated;

grant select on public.memberships to authenticated;
grant update (role, job_title, deleted_at) on public.memberships to authenticated;

grant select, insert on public.invites to authenticated;
grant update (role, job_title, deleted_at) on public.invites to authenticated;

grant select, insert, update on
  public.fields, public.livestock_groups, public.inventory_items, public.products,
  public.stock_movements, public.sales, public.expenses, public.tasks
to authenticated;

grant select on public.audit_log to authenticated;

-- ---------------------------------------------------------------------------
-- Enable RLS everywhere
-- ---------------------------------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.farms            enable row level security;
alter table public.memberships      enable row level security;
alter table public.invites          enable row level security;
alter table public.fields           enable row level security;
alter table public.livestock_groups enable row level security;
alter table public.inventory_items  enable row level security;
alter table public.stock_movements  enable row level security;
alter table public.products         enable row level security;
alter table public.sales            enable row level security;
alter table public.expenses         enable row level security;
alter table public.tasks            enable row level security;
alter table public.audit_log        enable row level security;

-- profiles ------------------------------------------------------------------
create policy profiles_select on public.profiles for select to authenticated
  using (id = app.current_user_id() or app.manages_person(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = app.current_user_id())
  with check (id = app.current_user_id());

-- farms ---------------------------------------------------------------------
-- Created only through public.create_farm().
create policy farms_select on public.farms for select to authenticated
  using (app.is_member(id));
create policy farms_update on public.farms for update to authenticated
  using (app.is_owner(id))
  with check (app.is_owner(id));

-- memberships ---------------------------------------------------------------
-- Created only through create_farm() and accept_invite().
create policy memberships_select on public.memberships for select to authenticated
  using (user_id = app.current_user_id() or app.is_manager(farm_id));
create policy memberships_update on public.memberships for update to authenticated
  using (app.is_owner(farm_id))
  with check (app.is_owner(farm_id));

-- invites -------------------------------------------------------------------
create policy invites_select on public.invites for select to authenticated
  using (app.is_owner(farm_id));
create policy invites_insert on public.invites for insert to authenticated
  with check (app.is_owner(farm_id) and created_by = app.current_user_id()
              and accepted_at is null and deleted_at is null);
create policy invites_update on public.invites for update to authenticated
  using (app.is_owner(farm_id))
  with check (app.is_owner(farm_id));

-- Lists that workers pick from: fields, livestock, inventory items, products.
-- Everyone in the farm reads them; owners and managers maintain them.
do $$
declare t text;
begin
  foreach t in array array['fields', 'livestock_groups', 'inventory_items', 'products'] loop
    execute format($p$
      create policy %1$s_select on public.%1$I for select to authenticated
        using (app.is_manager(farm_id) or (app.is_member(farm_id) and deleted_at is null));
      create policy %1$s_insert on public.%1$I for insert to authenticated
        with check (app.is_manager(farm_id) and created_by = app.current_user_id() and deleted_at is null);
      create policy %1$s_update on public.%1$I for update to authenticated
        using (app.is_manager(farm_id))
        with check (app.is_manager(farm_id));
    $p$, t);
  end loop;
end
$$;

-- Entries anyone in the farm can add: stock movements, sales, expenses.
-- Workers see only what they entered; owners and managers see everything.
do $$
declare t text;
begin
  foreach t in array array['stock_movements', 'sales', 'expenses'] loop
    execute format($p$
      create policy %1$s_select on public.%1$I for select to authenticated
        using (app.is_manager(farm_id)
               or (app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null));
      create policy %1$s_insert on public.%1$I for insert to authenticated
        with check (app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null);
      create policy %1$s_update on public.%1$I for update to authenticated
        using (app.is_manager(farm_id))
        with check (app.is_manager(farm_id));
    $p$, t);
  end loop;
end
$$;

-- tasks ---------------------------------------------------------------------
-- Workers see tasks given to them, unassigned farm tasks, and ones they made.
-- They can mark those done (the guard trigger below limits what they change).
create policy tasks_select on public.tasks for select to authenticated
  using (
    app.is_manager(farm_id)
    or (app.is_member(farm_id) and deleted_at is null
        and (assigned_to is null or assigned_to = app.current_user_id()
             or created_by = app.current_user_id()))
  );
create policy tasks_insert on public.tasks for insert to authenticated
  with check (
    app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null
    and (app.is_manager(farm_id) or assigned_to is null or assigned_to = app.current_user_id())
  );
create policy tasks_update on public.tasks for update to authenticated
  using (
    app.is_manager(farm_id)
    or (app.is_member(farm_id) and deleted_at is null
        and (assigned_to is null or assigned_to = app.current_user_id()))
  )
  with check (
    app.is_manager(farm_id)
    or (app.is_member(farm_id) and deleted_at is null
        and (assigned_to is null or assigned_to = app.current_user_id()))
  );

-- audit_log -----------------------------------------------------------------
create policy audit_log_select on public.audit_log for select to authenticated
  using (app.is_manager(farm_id));

-- ---------------------------------------------------------------------------
-- Guards
-- ---------------------------------------------------------------------------

-- A row never moves to another farm and its author never changes.
create or replace function app.guard_identity_columns()
returns trigger
language plpgsql
as $$
begin
  if new.farm_id is distinct from old.farm_id then
    raise exception 'farm_id cannot be changed' using errcode = '42501';
  end if;
  if new.created_by is distinct from old.created_by
     or new.created_at is distinct from old.created_at then
    raise exception 'created_by and created_at cannot be changed' using errcode = '42501';
  end if;
  return new;
end
$$;

do $$
declare t text;
begin
  foreach t in array array['memberships', 'invites', 'fields', 'livestock_groups', 'inventory_items',
                           'stock_movements', 'products', 'sales', 'expenses', 'tasks'] loop
    execute format('create trigger guard_identity before update on public.%I
                    for each row execute function app.guard_identity_columns()', t);
  end loop;
end
$$;

-- The stock ledger is append-only. A mistake is fixed with an 'adjust'
-- movement; an owner or manager may also void a row by setting deleted_at.
create or replace function app.guard_stock_movement_update()
returns trigger
language plpgsql
as $$
begin
  if (to_jsonb(new) - 'deleted_at') is distinct from (to_jsonb(old) - 'deleted_at') then
    raise exception 'Stock movements cannot be edited. Record an adjustment instead.'
      using errcode = '42501';
  end if;
  return new;
end
$$;

create trigger guard_ledger before update on public.stock_movements
  for each row execute function app.guard_stock_movement_update();

-- Workers may only mark a task done or undone and add a note.
create or replace function app.guard_task_update()
returns trigger
language plpgsql
as $$
begin
  if app.current_user_id() is null or app.is_manager(old.farm_id) then
    return new;
  end if;
  if (to_jsonb(new) - array['done_at', 'done_by', 'note'])
     is distinct from (to_jsonb(old) - array['done_at', 'done_by', 'note']) then
    raise exception 'You can only mark this task done or add a note.' using errcode = '42501';
  end if;
  if new.done_by is not null and new.done_by <> app.current_user_id() then
    raise exception 'done_by must be you' using errcode = '42501';
  end if;
  return new;
end
$$;

create trigger guard_task before update on public.tasks
  for each row execute function app.guard_task_update();

-- A farm always keeps at least one active owner.
create or replace function app.guard_last_owner()
returns trigger
language plpgsql
as $$
begin
  if old.role = 'owner' and old.deleted_at is null
     and (new.role <> 'owner' or new.deleted_at is not null)
     and not exists (
       select 1 from public.memberships m
       where m.farm_id = old.farm_id and m.role = 'owner'
         and m.deleted_at is null and m.id <> old.id
     ) then
    raise exception 'A farm must keep at least one owner.' using errcode = '23514';
  end if;
  return new;
end
$$;

create trigger guard_last_owner before update on public.memberships
  for each row execute function app.guard_last_owner();

-- ---------------------------------------------------------------------------
-- Audit log: every edit, soft delete, restore and hard delete.
-- tg_argv[0] names the column holding the farm id ('farm_id', or 'id' on farms).
-- ---------------------------------------------------------------------------
create or replace function app.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb := case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end;
  v_new jsonb := case when tg_op = 'UPDATE' then to_jsonb(new) end;
  v_action public.audit_action;
begin
  if tg_op = 'DELETE' then
    v_action := 'hard_delete';
  elsif v_old = v_new then
    return null;
  elsif v_old ->> 'deleted_at' is null and v_new ->> 'deleted_at' is not null then
    v_action := 'delete';
  elsif v_old ->> 'deleted_at' is not null and v_new ->> 'deleted_at' is null then
    v_action := 'restore';
  else
    v_action := 'update';
  end if;

  insert into public.audit_log (farm_id, table_name, row_id, action, old_data, new_data, created_by)
  values (
    (coalesce(v_new, v_old) ->> tg_argv[0])::uuid,
    tg_table_name,
    (v_old ->> 'id')::uuid,
    v_action,
    v_old,
    v_new,
    app.current_user_id()
  );
  return null;
end
$$;

create trigger audit after update or delete on public.farms
  for each row execute function app.audit_row('id');

do $$
declare t text;
begin
  foreach t in array array['memberships', 'invites', 'fields', 'livestock_groups', 'inventory_items',
                           'stock_movements', 'products', 'sales', 'expenses', 'tasks'] loop
    execute format('create trigger audit after update or delete on public.%I
                    for each row execute function app.audit_row(%L)', t, 'farm_id');
  end loop;
end
$$;

-- ---------------------------------------------------------------------------
-- Farm and invite functions (the only ways to create farms and memberships)
-- ---------------------------------------------------------------------------

-- The signed-in user creates a farm and becomes its owner.
create or replace function public.create_farm(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := app.current_user_id();
  v_farm uuid;
begin
  if v_me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = v_me) then
    raise exception 'Profile not found' using errcode = '42501';
  end if;

  insert into public.farms (name, created_by) values (trim(p_name), v_me)
  returning id into v_farm;

  insert into public.memberships (farm_id, user_id, role, created_by)
  values (v_farm, v_me, 'owner', v_me);

  return v_farm;
end
$$;

-- What the invite page shows before the person signs up. Callable without a
-- login; the token is the secret.
create or replace function public.get_invite(p_token uuid)
returns table (farm_name text, email text, role public.farm_role, is_open boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select f.name, i.email, i.role,
         (i.accepted_at is null and i.deleted_at is null and i.expires_at > now()) as is_open
  from public.invites i
  join public.farms f on f.id = i.farm_id and f.deleted_at is null
  where i.token = p_token
$$;

-- The signed-in user accepts an invite sent to their email address.
create or replace function public.accept_invite(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := app.current_user_id();
  v_inv public.invites;
  v_email text;
begin
  if v_me is null then
    raise exception 'Sign in first' using errcode = '42501';
  end if;

  select * into v_inv from public.invites
  where token = p_token and accepted_at is null and deleted_at is null and expires_at > now()
  for update;
  if not found then
    raise exception 'This invite link has expired or was already used.' using errcode = 'P0002';
  end if;

  select email into v_email from public.profiles where id = v_me;
  if lower(v_email) <> lower(v_inv.email) then
    raise exception 'This invite was sent to a different email address.' using errcode = '42501';
  end if;

  insert into public.memberships (farm_id, user_id, role, job_title, created_by)
  values (v_inv.farm_id, v_me, v_inv.role, v_inv.job_title, v_inv.created_by)
  on conflict (farm_id, user_id) do update
    set role = excluded.role, job_title = excluded.job_title, deleted_at = null
    where public.memberships.role <> 'owner';

  update public.invites set accepted_at = now(), accepted_by = v_me where id = v_inv.id;
  return v_inv.farm_id;
end
$$;

revoke all on function public.create_farm(text) from public, anon;
revoke all on function public.accept_invite(uuid) from public, anon;
revoke all on function public.get_invite(uuid) from public;
grant execute on function public.create_farm(text) to authenticated;
grant execute on function public.accept_invite(uuid) to authenticated;
grant execute on function public.get_invite(uuid) to anon, authenticated;
