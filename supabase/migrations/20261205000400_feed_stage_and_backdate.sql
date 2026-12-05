-- Two things for the animal records:
--
-- 1. Feed stage. Broilers move through Starter, Grower, Finisher; layers
--    through Starter (0 to 10 weeks), Grower and Layer mash. The group keeps its
--    current feed stage; each daily record keeps the stage that was fed that day.
--
-- 2. Backdating. A record can be for an earlier day (a forgotten entry, a paper
--    book being copied in). app.entry_date() is the one rule for all of them:
--    never in the future; staff may go back 7 days, owners and managers a year.
--    The row still keeps the real time it was typed in (created_at) and who
--    typed it, so a backdated entry is always visible as one.

alter table public.livestock_groups  add column feed_stage text check (length(feed_stage) <= 40);
alter table public.livestock_records add column feed_stage text check (length(feed_stage) <= 40);

create or replace function app.entry_date(p_farm uuid, p_date date)
returns date
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := app.farm_today(p_farm);
  v_back integer := case when app.is_manager(p_farm) then 400 else 7 end;
begin
  if p_date is null then
    return v_today;
  end if;
  if p_date > v_today then
    raise exception 'The date cannot be in the future' using errcode = '22023';
  end if;
  if p_date < v_today - v_back then
    if v_back = 7 then
      raise exception 'You can go back up to 7 days. Ask the owner or a manager for older entries.' using errcode = '22023';
    end if;
    raise exception 'That date is too far back' using errcode = '22023';
  end if;
  return p_date;
end
$$;
revoke all on function app.entry_date(uuid, date) from public;

drop function public.record_livestock_day(uuid, uuid, integer, integer, integer, uuid, numeric, numeric, text);

create function public.record_livestock_day(
  p_id uuid,
  p_group uuid,
  p_eggs integer default null,
  p_eggs_broken integer default null,
  p_deaths integer default 0,
  p_feed_item uuid default null,
  p_feed_quantity numeric default null,
  p_avg_weight_g numeric default null,
  p_note text default null,
  p_feed_stage text default null,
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
  v_move uuid;
  v_day date;
  v_stage text := nullif(trim(p_feed_stage), '');
begin
  select * into v_group from public.livestock_groups where id = p_group and deleted_at is null for update;
  if not found or not app.is_member(v_group.farm_id) then
    raise exception 'Pick a group from your farm' using errcode = '42501';
  end if;
  -- Already saved (a retry): nothing to do.
  if exists (select 1 from public.livestock_records where id = p_id) then
    return;
  end if;
  v_day := app.entry_date(v_group.farm_id, p_date);
  if coalesce(p_eggs, 0) = 0 and coalesce(p_eggs_broken, 0) = 0 and coalesce(p_deaths, 0) = 0
     and p_feed_item is null and v_stage is null and p_avg_weight_g is null and nullif(trim(p_note), '') is null then
    raise exception 'Enter at least one number' using errcode = '22023';
  end if;
  if coalesce(p_deaths, 0) > v_group.head_count then
    raise exception 'Deaths (%) are more than the % animals recorded in %', p_deaths, v_group.head_count, v_group.name
      using errcode = '22023';
  end if;

  if p_feed_item is not null then
    if p_feed_quantity is null or p_feed_quantity <= 0 then
      raise exception 'Enter how much feed' using errcode = '22023';
    end if;
    insert into public.stock_movements (farm_id, item_id, kind, quantity, note, occurred_at, created_by)
    values (v_group.farm_id, p_feed_item, 'out', p_feed_quantity,
            case when v_stage is null then format('Fed to %s', v_group.name) else format('Fed to %s (%s)', v_group.name, v_stage) end,
            case when v_day = app.farm_today(v_group.farm_id) then now() else (v_day::timestamp + time '12:00') at time zone (select timezone from public.farms where id = v_group.farm_id) end,
            v_me)
    returning id into v_move;
  end if;

  if coalesce(p_deaths, 0) > 0 then
    update public.livestock_groups set head_count = head_count - p_deaths where id = v_group.id;
  end if;
  -- Feeding a new stage is also "the group is on this feed now" (only for today's or newer records).
  if v_stage is not null and v_stage is distinct from v_group.feed_stage
     and v_day >= coalesce((select max(recorded_on) from public.livestock_records where group_id = v_group.id and feed_stage is not null and deleted_at is null), v_day) then
    update public.livestock_groups set feed_stage = v_stage where id = v_group.id;
  end if;

  insert into public.livestock_records (
    id, farm_id, group_id, recorded_on, eggs, eggs_broken, deaths,
    feed_item_id, feed_quantity, stock_movement_id, avg_weight_g, note, feed_stage, created_by
  ) values (
    p_id, v_group.farm_id, v_group.id, v_day,
    p_eggs, p_eggs_broken, coalesce(p_deaths, 0),
    p_feed_item, case when p_feed_item is null then null else p_feed_quantity end, v_move,
    p_avg_weight_g, nullif(trim(p_note), ''), v_stage, v_me
  );
end
$$;

revoke all on function public.record_livestock_day(uuid, uuid, integer, integer, integer, uuid, numeric, numeric, text, text, date) from public, anon;
grant execute on function public.record_livestock_day(uuid, uuid, integer, integer, integer, uuid, numeric, numeric, text, text, date) to authenticated;
