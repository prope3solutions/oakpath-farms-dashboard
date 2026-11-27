-- Totals for the Phase 2 screens (inventory, sales, expenses, fields, nav
-- badges). Same rules as the overview functions: each takes the farm id,
-- checks the caller is an owner or manager of that farm, and returns no rows
-- otherwise.

-- Sidebar badges: how many things need attention per screen.
create or replace function public.nav_counts(p_farm uuid)
returns table (fields_attention integer, low_stock integer, overdue_sales integer, open_tasks integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.fields f
      where f.farm_id = p_farm and f.deleted_at is null and f.stage = 'attention')::integer,
    (select count(*) from public.low_stock_alerts(p_farm))::integer,
    (select count(*) from public.sales s
      where s.farm_id = p_farm and s.deleted_at is null and s.status = 'pending'
        and s.due_on < app.farm_today(p_farm))::integer,
    (select count(*) from public.tasks t
      where t.farm_id = p_farm and t.deleted_at is null and t.done_at is null)::integer
  where app.is_manager(p_farm)
$$;

-- Sales screen tiles. "Collected" = paid or delivered; "to collect" = pending.
create or replace function public.sales_summary(p_farm uuid, p_from date, p_to date)
returns table (orders integer, collected_kobo bigint, to_collect_kobo bigint, overdue_kobo bigint, overdue_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*)::integer,
    coalesce(sum(s.amount_kobo) filter (where s.status in ('paid', 'delivered')), 0)::bigint,
    coalesce(sum(s.amount_kobo) filter (where s.status = 'pending'), 0)::bigint,
    coalesce(sum(s.amount_kobo) filter (where s.status = 'pending' and s.due_on < app.farm_today(p_farm)), 0)::bigint,
    (count(*) filter (where s.status = 'pending' and s.due_on < app.farm_today(p_farm)))::integer
  from public.sales s
  where s.farm_id = p_farm and s.deleted_at is null
    and s.sold_on between p_from and p_to
  -- HAVING (not WHERE) so a non-manager gets no row at all, not a row of zeros.
  having app.is_manager(p_farm)
$$;

create or replace function public.expenses_by_category(p_farm uuid, p_from date, p_to date)
returns table (category text, total_kobo bigint, entries integer)
language sql
stable
security definer
set search_path = ''
as $$
  select e.category, sum(e.amount_kobo)::bigint, count(*)::integer
  from public.expenses e
  where e.farm_id = p_farm and e.deleted_at is null
    and e.spent_on between p_from and p_to
    and app.is_manager(p_farm)
  group by e.category
  order by 2 desc
$$;

-- Fields screen tiles.
create or replace function public.field_summary(p_farm uuid)
returns table (total_ha numeric, under_crop_ha numeric, ready_ha numeric, attention_count integer, field_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(sum(f.area_ha), 0),
    coalesce(sum(f.area_ha) filter (where f.stage <> 'fallow'), 0),
    coalesce(sum(f.area_ha) filter (where f.stage = 'ready'), 0),
    (count(*) filter (where f.stage = 'attention'))::integer,
    count(*)::integer
  from public.fields f
  where f.farm_id = p_farm and f.deleted_at is null
  having app.is_manager(p_farm)
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'nav_counts(uuid)', 'sales_summary(uuid, date, date)',
    'expenses_by_category(uuid, date, date)', 'field_summary(uuid)'
  ] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end
$$;
