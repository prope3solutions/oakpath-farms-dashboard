-- Vaccination and medication programs.
--
--   health_programs        a farm's own schedule, e.g. "Pullets (vet chart)"
--   health_program_steps   each dose: day of age (or a range), route, remark,
--                          and optionally the stock item used (the vaccine)
--   livestock_groups       gets program_id + started_on (hatch / arrival date)
--   health_doses           "Given": who gave which step to which group, when
--
-- Due dates are worked out, not stored: started_on + day_from .. day_to.
-- Nothing about vaccines is hard-coded; each farm (and its vet) sets its own.

create table public.health_programs (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null references public.farms (id),
  name        text not null check (length(trim(name)) between 1 and 80),
  notes       text check (length(notes) <= 500),
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) default app.current_user_id(),
  deleted_at  timestamptz,
  unique (farm_id, id)
);

create table public.health_program_steps (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null,
  program_id  uuid not null,
  day_from    integer not null check (day_from between 0 and 2000),
  day_to      integer check (day_to between 0 and 2000),
  title       text not null check (length(trim(title)) between 1 and 120),
  route       text check (length(route) <= 40),        -- e.g. Oral, S/C, I/O, Wing web
  remark      text check (length(remark) <= 300),
  item_id     uuid,                                    -- vaccine or drug from stock
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) default app.current_user_id(),
  deleted_at  timestamptz,
  unique (farm_id, id),
  foreign key (farm_id, program_id) references public.health_programs (farm_id, id),
  foreign key (farm_id, item_id) references public.inventory_items (farm_id, id),
  check (day_to is null or day_to >= day_from)
);
create index health_program_steps_program_idx on public.health_program_steps (farm_id, program_id, day_from) where deleted_at is null;

alter table public.livestock_groups
  add column program_id uuid,
  add column started_on date,
  add foreign key (farm_id, program_id) references public.health_programs (farm_id, id);

create table public.health_doses (
  id                 uuid primary key,                 -- made on the phone
  farm_id            uuid not null,
  group_id           uuid not null,
  step_id            uuid not null,
  given_on           date not null,
  item_id            uuid,
  quantity           numeric(14, 3) check (quantity > 0),
  stock_movement_id  uuid references public.stock_movements (id),
  note               text check (length(note) <= 500),
  created_at         timestamptz not null default now(),
  created_by         uuid references public.profiles (id) default app.current_user_id(),
  deleted_at         timestamptz,
  foreign key (farm_id, group_id) references public.livestock_groups (farm_id, id),
  foreign key (farm_id, step_id) references public.health_program_steps (farm_id, id),
  foreign key (farm_id, item_id) references public.inventory_items (farm_id, id)
);
-- A step is given once per group.
create unique index health_doses_once on public.health_doses (group_id, step_id) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Rules
-- ---------------------------------------------------------------------------
alter table public.health_programs      enable row level security;
alter table public.health_program_steps enable row level security;
alter table public.health_doses         enable row level security;
revoke all on public.health_programs, public.health_program_steps, public.health_doses from anon, authenticated;
grant select, insert, update on public.health_programs, public.health_program_steps to authenticated;
grant select on public.health_doses to authenticated;

-- Programs and steps: everyone in the farm reads them; owners and managers maintain them.
do $$
declare t text;
begin
  foreach t in array array['health_programs', 'health_program_steps'] loop
    execute format($p$
      create policy %1$s_select on public.%1$I for select to authenticated
        using (app.is_manager(farm_id) or (app.is_member(farm_id) and deleted_at is null));
      create policy %1$s_insert on public.%1$I for insert to authenticated
        with check (app.is_manager(farm_id) and created_by = app.current_user_id() and deleted_at is null);
      create policy %1$s_update on public.%1$I for update to authenticated
        using (app.is_manager(farm_id))
        with check (app.is_manager(farm_id));
      create trigger guard_identity before update on public.%1$I
        for each row execute function app.guard_identity_columns();
      create trigger audit after update or delete on public.%1$I
        for each row execute function app.audit_row('farm_id');
    $p$, t);
  end loop;
end
$$;

-- Doses: like other entries, staff see their own and managers see all.
-- Written only through give_dose() / void_dose().
create policy health_doses_select on public.health_doses for select to authenticated
  using (app.is_manager(farm_id)
         or (app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null));
create trigger audit after update or delete on public.health_doses
  for each row execute function app.audit_row('farm_id');

-- ---------------------------------------------------------------------------
-- The schedule: every step for every group that has a program and a start date
-- ---------------------------------------------------------------------------
-- status: done | overdue | due (today is inside the window) | soon (within 7 days) | later
create or replace function public.health_schedule(p_farm uuid)
returns table (
  group_id uuid, group_name text, step_id uuid, title text, route text, remark text,
  item_id uuid, item_name text, item_unit text,
  due_from date, due_to date, status text, given_on date, given_by text, dose_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select app.farm_today(p_farm) as d)
  select g.id, g.name, s.id, s.title, s.route, s.remark,
         s.item_id, i.name, i.unit,
         g.started_on + s.day_from,
         g.started_on + coalesce(s.day_to, s.day_from),
         case
           when dz.id is not null then 'done'
           when g.started_on + coalesce(s.day_to, s.day_from) < (select d from today) then 'overdue'
           when g.started_on + s.day_from <= (select d from today) then 'due'
           when g.started_on + s.day_from <= (select d from today) + 7 then 'soon'
           else 'later'
         end,
         dz.given_on,
         case when app.is_manager(p_farm) then p.full_name end,
         dz.id
  from public.livestock_groups g
  join public.health_program_steps s on s.program_id = g.program_id and s.farm_id = g.farm_id and s.deleted_at is null
  left join public.inventory_items i on i.id = s.item_id
  left join public.health_doses dz on dz.group_id = g.id and dz.step_id = s.id and dz.deleted_at is null
  left join public.profiles p on p.id = dz.created_by
  where g.farm_id = p_farm and g.deleted_at is null and g.started_on is not null
    and app.is_member(p_farm)
  order by g.started_on + s.day_from, g.name, s.title
$$;

-- Mark a step as given (any member). Takes the vaccine out of stock if given.
create or replace function public.give_dose(
  p_id uuid,
  p_group uuid,
  p_step uuid,
  p_item uuid default null,
  p_quantity numeric default null,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := app.current_user_id();
  v_group public.livestock_groups;
  v_step public.health_program_steps;
  v_move uuid;
begin
  select * into v_group from public.livestock_groups where id = p_group and deleted_at is null;
  if not found or not app.is_member(v_group.farm_id) then
    raise exception 'Pick a group from your farm' using errcode = '42501';
  end if;
  if exists (select 1 from public.health_doses where id = p_id) then
    return; -- a retry
  end if;
  select * into v_step from public.health_program_steps
  where id = p_step and program_id = v_group.program_id and farm_id = v_group.farm_id and deleted_at is null;
  if not found then
    raise exception 'That step is not in this group''s program' using errcode = '22023';
  end if;
  if exists (select 1 from public.health_doses where group_id = p_group and step_id = p_step and deleted_at is null) then
    raise exception '% was already recorded for %', v_step.title, v_group.name using errcode = '22023';
  end if;

  if p_item is not null and coalesce(p_quantity, 0) > 0 then
    insert into public.stock_movements (farm_id, item_id, kind, quantity, note, created_by)
    values (v_group.farm_id, p_item, 'out', p_quantity, format('%s for %s', v_step.title, v_group.name), v_me)
    returning id into v_move;
  end if;

  insert into public.health_doses (id, farm_id, group_id, step_id, given_on, item_id, quantity, stock_movement_id, note, created_by)
  values (p_id, v_group.farm_id, v_group.id, v_step.id, app.farm_today(v_group.farm_id),
          case when v_move is null then null else p_item end,
          case when v_move is null then null else p_quantity end,
          v_move, nullif(trim(p_note), ''), v_me);
end
$$;

-- Undo a wrong "Given" (owners and managers). The vaccine goes back in stock.
create or replace function public.void_dose(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dose public.health_doses;
begin
  select * into v_dose from public.health_doses where id = p_id and deleted_at is null for update;
  if not found or not app.is_manager(v_dose.farm_id) then
    raise exception 'Dose not found' using errcode = '42501';
  end if;
  update public.health_doses set deleted_at = now() where id = v_dose.id;
  if v_dose.stock_movement_id is not null then
    update public.stock_movements set deleted_at = now() where id = v_dose.stock_movement_id and deleted_at is null;
  end if;
end
$$;

revoke all on function public.health_schedule(uuid) from public, anon;
revoke all on function public.give_dose(uuid, uuid, uuid, uuid, numeric, text) from public, anon;
revoke all on function public.void_dose(uuid) from public, anon;
grant execute on function public.health_schedule(uuid) to authenticated;
grant execute on function public.give_dose(uuid, uuid, uuid, uuid, numeric, text) to authenticated;
grant execute on function public.void_dose(uuid) to authenticated;
