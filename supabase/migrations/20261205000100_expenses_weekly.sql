-- Expenses by week: one row per week (Monday to Sunday), oldest first, for the
-- last p_weeks weeks including the current one. Weeks with no spending show 0
-- so the chart has no gaps. Owners and managers only.
create or replace function public.expenses_weekly(p_farm uuid, p_weeks integer default 8)
returns table (week_start date, total_kobo bigint, entries integer)
language sql
stable
security definer
set search_path = ''
as $$
  with bounds as (
    select date_trunc('week', app.farm_today(p_farm)::timestamp)::date as this_week
  )
  select w::date,
         coalesce(sum(e.amount_kobo), 0)::bigint,
         count(e.id)::integer
  from bounds b
  cross join lateral generate_series(
    b.this_week - 7 * (least(greatest(p_weeks, 1), 52) - 1), b.this_week, interval '7 days'
  ) w
  left join public.expenses e
    on e.farm_id = p_farm and e.deleted_at is null
   and e.spent_on >= w::date and e.spent_on < w::date + 7
  where app.is_manager(p_farm)
  group by w
  order by w
$$;

revoke all on function public.expenses_weekly(uuid, integer) from public, anon;
grant execute on function public.expenses_weekly(uuid, integer) to authenticated;
