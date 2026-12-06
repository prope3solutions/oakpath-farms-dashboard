-- Salaries paid in instalments.
--
-- A month's salary can now be paid in parts (an advance, "30k of my 50k"), as
-- many payments as needed. Each payment still writes its own Salaries expense.
--   balance  = what is still owed this month
--   over     = paid more than the salary: the extra counts toward next month
-- Overpaid money carries forward month by month (credit_kobo), so next month's
-- balance is smaller by what was overpaid. Unpaid money does not carry; a
-- short month just keeps showing its balance.

drop index public.salary_payments_once;
create index salary_payments_person_period_idx on public.salary_payments (person_id, period) where deleted_at is null;

drop function public.payroll_month(uuid, date);
drop function app.payroll_month_core(uuid, date);

create function app.payroll_month_core(p_farm uuid, p_month date)
returns table (
  person_id uuid, name text, job_title text, monthly_kobo bigint, due_on date, status text,
  payment_id uuid, paid_kobo bigint, paid_on date, method text,
  credit_kobo bigint, balance_kobo bigint, over_kobo bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with recursive
  m as (select date_trunc('month', p_month)::date as start, app.farm_today(p_farm) as today),
  people as (
    select p.* from public.payroll_people p
    where p.farm_id = p_farm and p.deleted_at is null and p.pay_type = 'monthly'
      and p.started_on <= ((select start from m) + interval '1 month - 1 day')::date
  ),
  -- Month by month from the start: what was paid, and the overpaid credit that rolls in.
  chain (person_id, mon, credit_in, paid, monthly) as (
    select pe.id, date_trunc('month', pe.started_on)::date, 0::bigint,
           coalesce((select sum(sp.amount_kobo) from public.salary_payments sp
                      where sp.person_id = pe.id and sp.period = date_trunc('month', pe.started_on)::date and sp.deleted_at is null), 0)::bigint,
           pe.monthly_kobo
    from people pe
    union all
    select c.person_id, (c.mon + interval '1 month')::date, greatest(c.paid + c.credit_in - c.monthly, 0)::bigint,
           coalesce((select sum(sp.amount_kobo) from public.salary_payments sp
                      where sp.person_id = c.person_id and sp.period = (c.mon + interval '1 month')::date and sp.deleted_at is null), 0)::bigint,
           c.monthly
    from chain c
    where c.mon < (select start from m)
  )
  select p.id, p.name, p.job_title, p.monthly_kobo,
         app.pay_date((select start from m), p.pay_day),
         case
           when c.paid + c.credit_in >= p.monthly_kobo then 'paid'
           when app.pay_date((select start from m), p.pay_day) < (select today from m) then 'overdue'
           when app.pay_date((select start from m), p.pay_day) <= (select today from m) + 3 then 'due'
           else 'upcoming'
         end,
         (select sp.id from public.salary_payments sp where sp.person_id = p.id and sp.period = (select start from m) and sp.deleted_at is null
           order by sp.paid_on desc, sp.created_at desc limit 1),
         c.paid,
         (select max(sp.paid_on) from public.salary_payments sp where sp.person_id = p.id and sp.period = (select start from m) and sp.deleted_at is null),
         (select sp.method from public.salary_payments sp where sp.person_id = p.id and sp.period = (select start from m) and sp.deleted_at is null
           order by sp.paid_on desc, sp.created_at desc limit 1),
         c.credit_in,
         greatest(p.monthly_kobo - c.credit_in - c.paid, 0)::bigint,
         greatest(c.paid + c.credit_in - p.monthly_kobo, 0)::bigint
  from people p
  join chain c on c.person_id = p.id and c.mon = (select start from m)
  where (p.active or c.paid > 0)
  order by app.pay_date((select start from m), p.pay_day), p.name
$$;
revoke all on function app.payroll_month_core(uuid, date) from public;

create function public.payroll_month(p_farm uuid, p_month date)
returns table (
  person_id uuid, name text, job_title text, monthly_kobo bigint, due_on date, status text,
  payment_id uuid, paid_kobo bigint, paid_on date, method text,
  credit_kobo bigint, balance_kobo bigint, over_kobo bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from app.payroll_month_core(p_farm, p_month) where app.is_manager(p_farm)
$$;
revoke all on function public.payroll_month(uuid, date) from public, anon;
grant execute on function public.payroll_month(uuid, date) to authenticated;

-- Pay some or all of a month's salary. No limit: paying more than is owed is
-- allowed and carries into next month.
create or replace function public.pay_salary(
  p_id uuid,
  p_person uuid,
  p_period date,
  p_amount_kobo bigint,
  p_paid_on date default null,
  p_method text default 'transfer',
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := app.current_user_id();
  v_p public.payroll_people;
  v_period date := date_trunc('month', p_period)::date;
  v_day date;
  v_expense uuid;
begin
  select * into v_p from public.payroll_people where id = p_person and deleted_at is null;
  if not found or not app.is_manager(v_p.farm_id) then
    raise exception 'Person not found' using errcode = '42501';
  end if;
  if exists (select 1 from public.salary_payments where id = p_id) then
    return; -- a retry
  end if;
  if p_amount_kobo is null or p_amount_kobo <= 0 then
    raise exception 'Enter the amount paid' using errcode = '22023';
  end if;
  v_day := coalesce(p_paid_on, app.farm_today(v_p.farm_id));
  if v_day > app.farm_today(v_p.farm_id) then
    raise exception 'The date cannot be in the future' using errcode = '22023';
  end if;

  insert into public.expenses (farm_id, category, description, amount_kobo, spent_on, note, created_by)
  values (v_p.farm_id, 'Salaries', format('Salary: %s, %s', v_p.name, to_char(v_period, 'FMMonth YYYY')),
          p_amount_kobo, v_day, nullif(trim(p_note), ''), v_me)
  returning id into v_expense;

  insert into public.salary_payments (id, farm_id, person_id, period, amount_kobo, paid_on, method, note, expense_id, created_by)
  values (p_id, v_p.farm_id, v_p.id, v_period, p_amount_kobo, v_day,
          coalesce(nullif(p_method, ''), 'transfer'), nullif(trim(p_note), ''), v_expense, v_me);
end
$$;

-- One row per farm that has something to remind about today.
create or replace function public.due_reminders(p_key text)
returns table (
  farm_id uuid, farm_name text, owner_emails text[], owner_names text[],
  salaries jsonb, vaccines jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_key is null or length(p_key) < 24
     or not exists (select 1 from app.cron_keys where key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')) then
    return;
  end if;

  return query
  with farms as (
    select f.id, f.name, app.farm_today(f.id) as today from public.farms f where f.deleted_at is null
  ),
  sal as (
    select f.id as farm_id,
           jsonb_agg(jsonb_build_object('name', p.name, 'amount_kobo', p.balance_kobo, 'due_on', p.due_on, 'status', p.status)
                     order by p.due_on, p.name) as items
    from farms f
    cross join lateral app.payroll_month_core(f.id, f.today) p
    where p.status in ('overdue', 'due')
    group by f.id
  ),
  vac as (
    select g.farm_id,
           jsonb_agg(jsonb_build_object('group', g.name, 'title', s.title,
                                        'due_on', g.started_on + s.day_from,
                                        'overdue', g.started_on + coalesce(s.day_to, s.day_from) < f.today)
                     order by g.started_on + s.day_from) as items
    from public.livestock_groups g
    join farms f on f.id = g.farm_id
    join public.health_program_steps s on s.program_id = g.program_id and s.farm_id = g.farm_id and s.deleted_at is null
    where g.deleted_at is null and g.started_on is not null
      and g.started_on + s.day_from <= f.today
      and not exists (select 1 from public.health_doses d where d.group_id = g.id and d.step_id = s.id and d.deleted_at is null)
    group by g.farm_id
  ),
  owners as (
    select m.farm_id, array_agg(p.email order by p.email) as emails, array_agg(coalesce(nullif(p.full_name, ''), p.email) order by p.email) as names
    from public.memberships m join public.profiles p on p.id = m.user_id
    where m.role = 'owner' and m.deleted_at is null and p.deleted_at is null
    group by m.farm_id
  )
  select f.id, f.name, o.emails, o.names, coalesce(sal.items, '[]'::jsonb), coalesce(vac.items, '[]'::jsonb)
  from farms f
  join owners o on o.farm_id = f.id
  left join sal on sal.farm_id = f.id
  left join vac on vac.farm_id = f.id
  where sal.items is not null or vac.items is not null;
end
$$;

revoke all on function public.due_reminders(text) from public;
grant execute on function public.due_reminders(text) to anon, authenticated;
