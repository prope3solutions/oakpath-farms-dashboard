-- Staff activity for owners and managers: what each person recorded, which
-- tasks they finished or missed, and a timeline. Read-only views over the
-- existing entries; like the other summaries, non-managers get no rows.

-- One row per person in the farm for a date range (farm-local dates).
create or replace function public.staff_activity(p_farm uuid, p_from date, p_to date)
returns table (
  user_id uuid, full_name text, role public.farm_role, job_title text,
  stock_entries bigint, sales bigint, expenses bigint, animal_records bigint, doses bigint,
  tasks_done bigint, tasks_missed bigint, last_active timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with tz as (select coalesce((select timezone from public.farms where id = p_farm), 'Africa/Lagos') as z),
  e as (
    -- Every entry with who made it and the farm-local day it was made.
    select created_by as who, created_at as at, 'stock' as kind from public.stock_movements where farm_id = p_farm and deleted_at is null
    union all select created_by, created_at, 'sale' from public.sales where farm_id = p_farm and deleted_at is null
    union all select created_by, created_at, 'expense' from public.expenses where farm_id = p_farm and deleted_at is null
    union all select created_by, created_at, 'animals' from public.livestock_records where farm_id = p_farm and deleted_at is null
    union all select created_by, created_at, 'dose' from public.health_doses where farm_id = p_farm and deleted_at is null
    union all select done_by, done_at, 'task' from public.tasks where farm_id = p_farm and deleted_at is null and done_at is not null
  ),
  r as (
    select * from e where (at at time zone (select z from tz))::date between p_from and p_to
  )
  select m.user_id, p.full_name, m.role, m.job_title,
         count(*) filter (where r.kind = 'stock'),
         count(*) filter (where r.kind = 'sale'),
         count(*) filter (where r.kind = 'expense'),
         count(*) filter (where r.kind = 'animals'),
         count(*) filter (where r.kind = 'dose'),
         count(*) filter (where r.kind = 'task'),
         (select count(*) from public.tasks t
           where t.farm_id = p_farm and t.deleted_at is null and t.assigned_to = m.user_id and t.done_at is null
             and t.due_at is not null and t.due_at < now()
             and (t.due_at at time zone (select z from tz))::date between p_from and p_to),
         (select max(at) from e where e.who = m.user_id)
  from public.memberships m
  join public.profiles p on p.id = m.user_id
  left join r on r.who = m.user_id
  where m.farm_id = p_farm and m.deleted_at is null and app.is_manager(p_farm)
  group by m.user_id, p.full_name, m.role, m.job_title
  order by count(r.kind) desc, p.full_name
$$;

-- One person's timeline: every entry, newest first, with a short description.
create or replace function public.staff_timeline(p_farm uuid, p_user uuid, p_from date, p_to date)
returns table (at timestamptz, kind text, text text, amount_kobo bigint)
language sql
stable
security definer
set search_path = ''
as $$
  with tz as (select coalesce((select timezone from public.farms where id = p_farm), 'Africa/Lagos') as z),
  e as (
    select m.created_at as at, 'stock' as kind,
           format('%s %s %s of %s', case m.kind when 'in' then 'Stock in:' when 'out' then 'Stock out:' else 'Stock count:' end,
                  trim(to_char(abs(m.quantity), 'FM999999990.###')),
                  case when i.unit ~ '^[0-9]' then '× ' || i.unit else i.unit end, i.name) as text,
           null::bigint as amount_kobo
    from public.stock_movements m join public.inventory_items i on i.id = m.item_id
    where m.farm_id = p_farm and m.created_by = p_user and m.deleted_at is null
    union all
    select s.created_at, 'sale', format('Sale: %s %s%s', trim(to_char(s.quantity, 'FM999999990.###')), pr.name,
                                        case when s.customer_name is not null then ' to ' || s.customer_name else '' end), s.amount_kobo
    from public.sales s join public.products pr on pr.id = s.product_id
    where s.farm_id = p_farm and s.created_by = p_user and s.deleted_at is null
    union all
    select x.created_at, 'expense', format('Expense: %s (%s)', x.description, x.category), x.amount_kobo
    from public.expenses x where x.farm_id = p_farm and x.created_by = p_user and x.deleted_at is null
    union all
    select r.created_at, 'animals',
           g.name || ': ' || coalesce(nullif(concat_ws(', ',
             case when r.eggs is not null then r.eggs || ' eggs' end,
             case when r.deaths > 0 then r.deaths || ' died' end,
             case when r.feed_quantity is not null then 'fed' end,
             case when r.avg_weight_g is not null then 'weighed' end), ''), 'checked, nothing to report'), null
    from public.livestock_records r join public.livestock_groups g on g.id = r.group_id
    where r.farm_id = p_farm and r.created_by = p_user and r.deleted_at is null
    union all
    select d.created_at, 'dose', format('Gave %s to %s', st.title, g.name), null
    from public.health_doses d
    join public.health_program_steps st on st.id = d.step_id
    join public.livestock_groups g on g.id = d.group_id
    where d.farm_id = p_farm and d.created_by = p_user and d.deleted_at is null
    union all
    select t.done_at, 'task', 'Task done: ' || t.title, null
    from public.tasks t where t.farm_id = p_farm and t.done_by = p_user and t.deleted_at is null and t.done_at is not null
  )
  select e.at, e.kind, e.text, e.amount_kobo from e
  where (e.at at time zone (select z from tz))::date between p_from and p_to
    and app.is_manager(p_farm)
  order by e.at desc
  limit 500
$$;

revoke all on function public.staff_activity(uuid, date, date) from public, anon;
revoke all on function public.staff_timeline(uuid, uuid, date, date) from public, anon;
grant execute on function public.staff_activity(uuid, date, date) to authenticated;
grant execute on function public.staff_timeline(uuid, uuid, date, date) to authenticated;
