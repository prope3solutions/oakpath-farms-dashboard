-- Vaccines and medicine are now two separate things.
--
--   health_program_steps.kind   vaccine | medicine | care
--                               ("care" is the rest of a vet chart: switching
--                                feed, debeaking. It is listed with medicine.)
--   health_doses                a dose can now also be a one-off treatment that
--                               is not on any schedule (a sick pen): it has its
--                               own title and reason instead of a step.
--
-- Giving a dose or a treatment can be backdated like every other entry.

alter table public.health_program_steps
  add column kind text not null default 'vaccine' check (kind in ('vaccine', 'medicine', 'care'));

-- Sort the steps already there by what they say.
update public.health_program_steps set kind =
  case
    when title ~* '(vitamin|antibiotic|anticoccid|deworm|electrolyte|tonic|medic)' then 'medicine'
    when title ~* '(feed|mash|debeak|switch)' then 'care'
    else 'vaccine'
  end;

alter table public.health_doses
  alter column step_id drop not null,
  add column kind text not null default 'vaccine' check (kind in ('vaccine', 'medicine', 'care')),
  add column title text check (length(title) <= 120),
  add column reason text check (length(reason) <= 200),
  add constraint health_doses_step_or_title check (step_id is not null or title is not null);

update public.health_doses d set kind = s.kind
from public.health_program_steps s where s.id = d.step_id;

-- The schedule now says what kind each step is.
drop function public.health_schedule(uuid);
create function public.health_schedule(p_farm uuid)
returns table (
  group_id uuid, group_name text, step_id uuid, title text, route text, remark text,
  item_id uuid, item_name text, item_unit text,
  due_from date, due_to date, status text, given_on date, given_by text, dose_id uuid, kind text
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
         dz.id,
         s.kind
  from public.livestock_groups g
  join public.health_program_steps s on s.program_id = g.program_id and s.farm_id = g.farm_id and s.deleted_at is null
  left join public.inventory_items i on i.id = s.item_id
  left join public.health_doses dz on dz.group_id = g.id and dz.step_id = s.id and dz.deleted_at is null
  left join public.profiles p on p.id = dz.created_by
  where g.farm_id = p_farm and g.deleted_at is null and g.started_on is not null
    and app.is_member(p_farm)
  order by g.started_on + s.day_from, g.name, s.title
$$;
revoke all on function public.health_schedule(uuid) from public, anon;
grant execute on function public.health_schedule(uuid) to authenticated;

-- Mark a scheduled step as given. Can be for an earlier day.
drop function public.give_dose(uuid, uuid, uuid, uuid, numeric, text);
create function public.give_dose(
  p_id uuid,
  p_group uuid,
  p_step uuid,
  p_item uuid default null,
  p_quantity numeric default null,
  p_note text default null,
  p_date date default null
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
  v_day date;
begin
  select * into v_group from public.livestock_groups where id = p_group and deleted_at is null;
  if not found or not app.is_member(v_group.farm_id) then
    raise exception 'Pick a group from your farm' using errcode = '42501';
  end if;
  if exists (select 1 from public.health_doses where id = p_id) then
    return; -- a retry
  end if;
  v_day := app.entry_date(v_group.farm_id, p_date);
  select * into v_step from public.health_program_steps
  where id = p_step and program_id = v_group.program_id and farm_id = v_group.farm_id and deleted_at is null;
  if not found then
    raise exception 'That step is not in this group''s program' using errcode = '22023';
  end if;
  if exists (select 1 from public.health_doses where group_id = p_group and step_id = p_step and deleted_at is null) then
    raise exception '% was already recorded for %', v_step.title, v_group.name using errcode = '22023';
  end if;

  if p_item is not null and coalesce(p_quantity, 0) > 0 then
    insert into public.stock_movements (farm_id, item_id, kind, quantity, note, occurred_at, created_by)
    values (v_group.farm_id, p_item, 'out', p_quantity, format('%s for %s', v_step.title, v_group.name),
            case when v_day = app.farm_today(v_group.farm_id) then now()
                 else (v_day::timestamp + time '12:00') at time zone (select timezone from public.farms where id = v_group.farm_id) end,
            v_me)
    returning id into v_move;
  end if;

  insert into public.health_doses (id, farm_id, group_id, step_id, kind, given_on, item_id, quantity, stock_movement_id, note, created_by)
  values (p_id, v_group.farm_id, v_group.id, v_step.id, v_step.kind, v_day,
          case when v_move is null then null else p_item end,
          case when v_move is null then null else p_quantity end,
          v_move, nullif(trim(p_note), ''), v_me);
end
$$;
revoke all on function public.give_dose(uuid, uuid, uuid, uuid, numeric, text, date) from public, anon;
grant execute on function public.give_dose(uuid, uuid, uuid, uuid, numeric, text, date) to authenticated;

-- A one-off treatment that is not on any schedule: "gave Layer house 1 antibiotics for a cough".
create or replace function public.give_medicine(
  p_id uuid,
  p_group uuid,
  p_title text,
  p_reason text default null,
  p_item uuid default null,
  p_quantity numeric default null,
  p_date date default null,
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
  v_move uuid;
  v_day date;
  v_title text := nullif(trim(p_title), '');
begin
  select * into v_group from public.livestock_groups where id = p_group and deleted_at is null;
  if not found or not app.is_member(v_group.farm_id) then
    raise exception 'Pick a group from your farm' using errcode = '42501';
  end if;
  if exists (select 1 from public.health_doses where id = p_id) then
    return; -- a retry
  end if;
  if v_title is null then
    raise exception 'Say which medicine' using errcode = '22023';
  end if;
  v_day := app.entry_date(v_group.farm_id, p_date);

  if p_item is not null then
    if p_quantity is null or p_quantity <= 0 then
      raise exception 'Enter how much was used' using errcode = '22023';
    end if;
    insert into public.stock_movements (farm_id, item_id, kind, quantity, note, occurred_at, created_by)
    values (v_group.farm_id, p_item, 'out', p_quantity, format('%s for %s', v_title, v_group.name),
            case when v_day = app.farm_today(v_group.farm_id) then now()
                 else (v_day::timestamp + time '12:00') at time zone (select timezone from public.farms where id = v_group.farm_id) end,
            v_me)
    returning id into v_move;
  end if;

  insert into public.health_doses (id, farm_id, group_id, step_id, kind, title, reason, given_on, item_id, quantity, stock_movement_id, note, created_by)
  values (p_id, v_group.farm_id, v_group.id, null, 'medicine', v_title, nullif(trim(p_reason), ''), v_day,
          case when v_move is null then null else p_item end,
          case when v_move is null then null else p_quantity end,
          v_move, nullif(trim(p_note), ''), v_me);
end
$$;
revoke all on function public.give_medicine(uuid, uuid, text, text, uuid, numeric, date, text) from public, anon;
grant execute on function public.give_medicine(uuid, uuid, text, text, uuid, numeric, date, text) to authenticated;
