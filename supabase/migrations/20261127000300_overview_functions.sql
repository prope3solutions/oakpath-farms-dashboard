-- Read functions behind the owner overview. The browser never loads raw rows
-- to add them up; it calls these.
--
-- Each one takes the farm id and checks the caller's role itself:
--   stock_levels / low_stock_alerts   any member (workers need stock on hand)
--   everything else                   owner or manager; others get no rows
--
-- They run as SECURITY DEFINER so totals are complete even though workers can
-- only read their own entries. Each one filters to the given farm and checks
-- membership first, so no farm can see another's numbers.

-- "Today" for the farm, in the farm's own timezone.
create or replace function app.farm_today(p_farm uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce((select timezone from public.farms where id = p_farm), 'Africa/Lagos'))::date
$$;

-- ---------------------------------------------------------------------------
-- Stock on hand per item = sum of the ledger.
--   in  adds, out subtracts, adjust is signed.
-- used_per_day is the average of 'out' movements over the last 14 days.
-- ---------------------------------------------------------------------------
create or replace function public.stock_levels(p_farm uuid)
returns table (
  item_id          uuid,
  name             text,
  unit             text,
  reorder_level    numeric,
  on_hand          numeric,
  used_per_day     numeric,
  days_left        integer,
  is_low           boolean,
  last_movement_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with totals as (
    select
      i.id, i.name, i.unit, i.reorder_level,
      coalesce(sum(case m.kind when 'out' then -m.quantity else m.quantity end), 0) as on_hand,
      coalesce(sum(m.quantity) filter (
        where m.kind = 'out' and m.occurred_at >= now() - interval '14 days'), 0) / 14.0 as used_per_day,
      max(m.occurred_at) as last_movement_at
    from public.inventory_items i
    left join public.stock_movements m
      on m.farm_id = i.farm_id and m.item_id = i.id and m.deleted_at is null
    where i.farm_id = p_farm
      and i.deleted_at is null
      and app.is_member(p_farm)
    group by i.id
  )
  select
    id, name, unit, reorder_level, on_hand,
    round(used_per_day, 3),
    case when used_per_day > 0 then greatest(floor(on_hand / used_per_day), 0)::integer end,
    on_hand <= reorder_level,
    last_movement_at
  from totals
  order by lower(name)
$$;

create or replace function public.low_stock_alerts(p_farm uuid)
returns table (
  item_id uuid, name text, unit text, reorder_level numeric,
  on_hand numeric, used_per_day numeric, days_left integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.item_id, s.name, s.unit, s.reorder_level, s.on_hand, s.used_per_day, s.days_left
  from public.stock_levels(p_farm) s
  where s.is_low
  order by s.days_left asc nulls last, s.on_hand asc
$$;

-- ---------------------------------------------------------------------------
-- Money totals for a date range (both ends included).
-- Revenue counts every sale that is not deleted, paid or not; unpaid is
-- reported separately.
-- ---------------------------------------------------------------------------
create or replace function public.period_totals(p_farm uuid, p_from date, p_to date)
returns table (
  revenue_kobo   bigint,
  expenses_kobo  bigint,
  unpaid_kobo    bigint,
  sales_count    integer,
  expense_count  integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce((select sum(s.amount_kobo) from public.sales s
              where s.farm_id = p_farm and s.deleted_at is null
                and s.sold_on between p_from and p_to), 0)::bigint,
    coalesce((select sum(e.amount_kobo) from public.expenses e
              where e.farm_id = p_farm and e.deleted_at is null
                and e.spent_on between p_from and p_to), 0)::bigint,
    coalesce((select sum(s.amount_kobo) from public.sales s
              where s.farm_id = p_farm and s.deleted_at is null and s.status = 'pending'
                and s.sold_on between p_from and p_to), 0)::bigint,
    (select count(*) from public.sales s
     where s.farm_id = p_farm and s.deleted_at is null
       and s.sold_on between p_from and p_to)::integer,
    (select count(*) from public.expenses e
     where e.farm_id = p_farm and e.deleted_at is null
       and e.spent_on between p_from and p_to)::integer
  where app.is_manager(p_farm)
$$;

-- Revenue and expenses split into buckets for a chart.
-- p_step is the bucket size, e.g. '1 day', '3 days', '1 week', '1 month'.
create or replace function public.money_series(p_farm uuid, p_from date, p_to date, p_step interval)
returns table (bucket_start date, bucket_end date, revenue_kobo bigint, expenses_kobo bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with buckets as (
    select g::date as b_start, least((g + p_step)::date - 1, p_to) as b_end
    from generate_series(p_from::timestamp, p_to::timestamp, p_step) g
  )
  select
    b.b_start,
    b.b_end,
    coalesce((select sum(s.amount_kobo) from public.sales s
              where s.farm_id = p_farm and s.deleted_at is null
                and s.sold_on between b.b_start and b.b_end), 0)::bigint,
    coalesce((select sum(e.amount_kobo) from public.expenses e
              where e.farm_id = p_farm and e.deleted_at is null
                and e.spent_on between b.b_start and b.b_end), 0)::bigint
  from buckets b
  where app.is_manager(p_farm)
  order by b.b_start
$$;

-- Sales and expense totals by calendar month, most recent p_months months.
create or replace function public.monthly_totals(p_farm uuid, p_months integer default 12)
returns table (month date, revenue_kobo bigint, expenses_kobo bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select ms.bucket_start, ms.revenue_kobo, ms.expenses_kobo
  from public.money_series(
    p_farm,
    (date_trunc('month', app.farm_today(p_farm)) - make_interval(months => greatest(p_months, 1) - 1))::date,
    app.farm_today(p_farm),
    interval '1 month'
  ) ms
$$;

create or replace function public.revenue_by_product(p_farm uuid, p_from date, p_to date)
returns table (product_id uuid, name text, unit text, quantity numeric, revenue_kobo bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.name, p.unit, sum(s.quantity), sum(s.amount_kobo)::bigint
  from public.sales s
  join public.products p on p.farm_id = s.farm_id and p.id = s.product_id
  where s.farm_id = p_farm
    and s.deleted_at is null
    and s.sold_on between p_from and p_to
    and app.is_manager(p_farm)
  group by p.id
  order by 5 desc
$$;

-- ---------------------------------------------------------------------------
-- Small summaries for overview cards
-- ---------------------------------------------------------------------------
create or replace function public.task_summary(p_farm uuid)
returns table (open_count integer, due_today integer, done_today integer, overdue_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*) filter (where t.done_at is null)::integer,
    count(*) filter (where (t.due_at at time zone f.timezone)::date = app.farm_today(p_farm))::integer,
    count(*) filter (where (t.done_at at time zone f.timezone)::date = app.farm_today(p_farm))::integer,
    count(*) filter (where t.done_at is null and t.due_at < now())::integer
  from public.farms f
  left join public.tasks t on t.farm_id = f.id and t.deleted_at is null
  where f.id = p_farm and app.is_manager(p_farm)
$$;

create or replace function public.livestock_summary(p_farm uuid)
returns table (kind text, groups integer, head_count bigint, needs_attention integer)
language sql
stable
security definer
set search_path = ''
as $$
  select g.kind, count(*)::integer, sum(g.head_count)::bigint,
         count(*) filter (where g.status <> 'healthy')::integer
  from public.livestock_groups g
  where g.farm_id = p_farm and g.deleted_at is null and app.is_manager(p_farm)
  group by g.kind
  order by 3 desc
$$;

-- Everything that needs the owner's eye, for the alerts bell and overview.
--   severity: 'bad' (act now) or 'warn' (soon)
--   screen:   which app screen the alert opens
create or replace function public.overview_alerts(p_farm uuid)
returns table (severity text, title text, detail text, screen text, ref_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select * from (
    select 'bad'::text, format('Field %s (%s)', f.name, coalesce(f.crop, 'no crop')),
           coalesce(f.issue, 'Needs attention'), 'fields'::text, f.id
    from public.fields f
    where f.farm_id = p_farm and f.deleted_at is null and f.stage = 'attention'
    union all
    select 'warn', format('Field %s is ready to harvest', f.name),
           concat_ws(', ', f.crop, case when f.area_ha is not null then trim_scale(f.area_ha) || ' ha' end),
           'fields', f.id
    from public.fields f
    where f.farm_id = p_farm and f.deleted_at is null and f.stage = 'ready'
    union all
    select 'bad', format('%s is low', l.name),
           format('%s%s left%s', trim_scale(l.on_hand),
                  case when l.unit ~ '^[0-9]' then ' × ' else ' ' end || l.unit,
                  case when l.days_left is not null then format(', about %s days', l.days_left) else '' end),
           'inventory', l.item_id
    from public.low_stock_alerts(p_farm) l
    union all
    select 'bad', format('Unpaid sale to %s is overdue', coalesce(nullif(s.customer_name, ''), 'a customer')),
           format('Due %s', to_char(s.due_on, 'DD Mon')), 'sales', s.id
    from public.sales s
    where s.farm_id = p_farm and s.deleted_at is null and s.status = 'pending'
      and s.due_on < app.farm_today(p_farm)
    union all
    select case g.status when 'attention' then 'bad' else 'warn' end,
           format('%s needs a check', g.name), coalesce(g.notes, g.kind), 'livestock', g.id
    from public.livestock_groups g
    where g.farm_id = p_farm and g.deleted_at is null and g.status <> 'healthy'
  ) a (severity, title, detail, screen, ref_id)
  where app.is_manager(p_farm)
  order by case a.severity when 'bad' then 0 else 1 end, a.title
$$;

-- ---------------------------------------------------------------------------
-- Who can call what
-- ---------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array[
    'stock_levels(uuid)', 'low_stock_alerts(uuid)', 'period_totals(uuid, date, date)',
    'money_series(uuid, date, date, interval)', 'monthly_totals(uuid, integer)',
    'revenue_by_product(uuid, date, date)', 'task_summary(uuid)', 'livestock_summary(uuid)',
    'overview_alerts(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end
$$;
