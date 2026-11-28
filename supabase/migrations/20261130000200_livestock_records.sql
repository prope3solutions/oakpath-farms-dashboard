-- Daily records for animals (birds first, but any group works): eggs, deaths,
-- feed given, a weight sample. Staff record; owners and managers see totals.
--
-- Saving one record can also:
--   * take the feed out of stock (a normal 'out' row in the stock ledger)
--   * lower the group's head count by the deaths (audited like any edit)
-- so it goes through record_livestock_day(), which does all of it at once.

create table public.livestock_records (
  id                 uuid primary key,                 -- made on the phone, so retries never double-save
  farm_id            uuid not null,
  group_id           uuid not null,
  recorded_on        date not null,
  eggs               integer check (eggs >= 0 and eggs <= 1000000),
  eggs_broken        integer check (eggs_broken >= 0 and eggs_broken <= 1000000),
  deaths             integer not null default 0 check (deaths >= 0 and deaths <= 1000000),
  feed_item_id       uuid,
  feed_quantity      numeric(14, 3) check (feed_quantity > 0),
  stock_movement_id  uuid references public.stock_movements (id),
  avg_weight_g       numeric(9, 1) check (avg_weight_g > 0 and avg_weight_g < 1000000),
  note               text check (length(note) <= 500),
  created_at         timestamptz not null default now(),
  created_by         uuid references public.profiles (id) default app.current_user_id(),
  deleted_at         timestamptz,
  foreign key (farm_id, group_id) references public.livestock_groups (farm_id, id),
  foreign key (farm_id, feed_item_id) references public.inventory_items (farm_id, id),
  check ((feed_item_id is null) = (feed_quantity is null))
);
create index livestock_records_group_idx on public.livestock_records (farm_id, group_id, recorded_on desc) where deleted_at is null;
create index livestock_records_creator_idx on public.livestock_records (created_by, created_at desc);

alter table public.livestock_records enable row level security;
revoke all on public.livestock_records from anon, authenticated;
grant select on public.livestock_records to authenticated;
-- Same rule as other entries: staff see their own, owners and managers see all.
-- Rows are written only by the functions below.
create policy livestock_records_select on public.livestock_records for select to authenticated
  using (app.is_manager(farm_id)
         or (app.is_member(farm_id) and created_by = app.current_user_id() and deleted_at is null));

create trigger audit after update or delete on public.livestock_records
  for each row execute function app.audit_row('farm_id');

-- ---------------------------------------------------------------------------
-- Save a day's record (any member of the farm)
-- ---------------------------------------------------------------------------
create or replace function public.record_livestock_day(
  p_id uuid,
  p_group uuid,
  p_eggs integer default null,
  p_eggs_broken integer default null,
  p_deaths integer default 0,
  p_feed_item uuid default null,
  p_feed_quantity numeric default null,
  p_avg_weight_g numeric default null,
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
begin
  select * into v_group from public.livestock_groups where id = p_group and deleted_at is null for update;
  if not found or not app.is_member(v_group.farm_id) then
    raise exception 'Pick a group from your farm' using errcode = '42501';
  end if;
  -- Already saved (a retry): nothing to do.
  if exists (select 1 from public.livestock_records where id = p_id) then
    return;
  end if;
  if coalesce(p_eggs, 0) = 0 and coalesce(p_eggs_broken, 0) = 0 and coalesce(p_deaths, 0) = 0
     and p_feed_item is null and p_avg_weight_g is null and nullif(trim(p_note), '') is null then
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
    insert into public.stock_movements (farm_id, item_id, kind, quantity, note, created_by)
    values (v_group.farm_id, p_feed_item, 'out', p_feed_quantity, format('Fed to %s', v_group.name), v_me)
    returning id into v_move;
  end if;

  if coalesce(p_deaths, 0) > 0 then
    update public.livestock_groups set head_count = head_count - p_deaths where id = v_group.id;
  end if;

  insert into public.livestock_records (
    id, farm_id, group_id, recorded_on, eggs, eggs_broken, deaths,
    feed_item_id, feed_quantity, stock_movement_id, avg_weight_g, note, created_by
  ) values (
    p_id, v_group.farm_id, v_group.id, app.farm_today(v_group.farm_id),
    p_eggs, p_eggs_broken, coalesce(p_deaths, 0),
    p_feed_item, case when p_feed_item is null then null else p_feed_quantity end, v_move,
    p_avg_weight_g, nullif(trim(p_note), ''), v_me
  );
end
$$;

-- Undo a wrong record (owners and managers): puts the deaths back on the
-- head count and voids the feed taken from stock. The record stays, crossed out.
create or replace function public.void_livestock_record(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rec public.livestock_records;
begin
  select * into v_rec from public.livestock_records where id = p_id and deleted_at is null for update;
  if not found or not app.is_manager(v_rec.farm_id) then
    raise exception 'Record not found' using errcode = '42501';
  end if;
  update public.livestock_records set deleted_at = now() where id = v_rec.id;
  if v_rec.deaths > 0 then
    update public.livestock_groups set head_count = head_count + v_rec.deaths where id = v_rec.group_id;
  end if;
  if v_rec.stock_movement_id is not null then
    update public.stock_movements set deleted_at = now() where id = v_rec.stock_movement_id and deleted_at is null;
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Totals for owners and managers
-- ---------------------------------------------------------------------------
-- Per day, for the egg chart: eggs collected and deaths across the farm.
create or replace function public.livestock_daily(p_farm uuid, p_from date, p_to date)
returns table (day date, eggs bigint, deaths bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select d::date,
         coalesce(sum(r.eggs), 0)::bigint,
         coalesce(sum(r.deaths), 0)::bigint
  from generate_series(p_from, p_to, interval '1 day') d
  left join public.livestock_records r
    on r.farm_id = p_farm and r.recorded_on = d::date and r.deleted_at is null
  where app.is_manager(p_farm)
  group by d
  order by d
$$;

-- Per group: today's eggs, 7-day eggs and deaths, lay rate, last weight.
create or replace function public.livestock_group_stats(p_farm uuid)
returns table (
  group_id uuid, eggs_today bigint, eggs_7d bigint, deaths_7d bigint, deaths_30d bigint,
  lay_rate_7d numeric, last_weight_g numeric, last_record_on date
)
language sql
stable
security definer
set search_path = ''
as $$
  with today as (select app.farm_today(p_farm) as d)
  select g.id,
         coalesce(sum(r.eggs) filter (where r.recorded_on = (select d from today)), 0)::bigint,
         coalesce(sum(r.eggs) filter (where r.recorded_on > (select d from today) - 7), 0)::bigint,
         coalesce(sum(r.deaths) filter (where r.recorded_on > (select d from today) - 7), 0)::bigint,
         coalesce(sum(r.deaths) filter (where r.recorded_on > (select d from today) - 30), 0)::bigint,
         case when g.head_count > 0 and count(r.eggs) filter (where r.recorded_on > (select d from today) - 7) > 0
              then round(100.0 * sum(r.eggs) filter (where r.recorded_on > (select d from today) - 7)
                         / (g.head_count * count(distinct r.recorded_on) filter (where r.eggs is not null and r.recorded_on > (select d from today) - 7)), 1)
         end,
         (array_agg(r.avg_weight_g order by r.recorded_on desc, r.created_at desc) filter (where r.avg_weight_g is not null))[1],
         max(r.recorded_on)
  from public.livestock_groups g
  left join public.livestock_records r on r.group_id = g.id and r.farm_id = g.farm_id and r.deleted_at is null
  where g.farm_id = p_farm and g.deleted_at is null and app.is_manager(p_farm)
  group by g.id, g.head_count
$$;

revoke all on function public.record_livestock_day(uuid, uuid, integer, integer, integer, uuid, numeric, numeric, text) from public, anon;
revoke all on function public.void_livestock_record(uuid) from public, anon;
revoke all on function public.livestock_daily(uuid, date, date) from public, anon;
revoke all on function public.livestock_group_stats(uuid) from public, anon;
grant execute on function public.record_livestock_day(uuid, uuid, integer, integer, integer, uuid, numeric, numeric, text) to authenticated;
grant execute on function public.void_livestock_record(uuid) to authenticated;
grant execute on function public.livestock_daily(uuid, date, date) to authenticated;
grant execute on function public.livestock_group_stats(uuid) to authenticated;
