-- Salaries: who is paid, how much, on what day; and each month's payment.
--
--   payroll_people   a name and a monthly salary. Can be someone with a login
--                    (user_id) or not (a casual hand, a security guard).
--   salary_payments  one row per person per month when paid. Paying also
--                    writes a "Salaries" expense, so profit stays right.
--
-- Owners and managers only.

create table public.payroll_people (
  id            uuid primary key default gen_random_uuid(),
  farm_id       uuid not null references public.farms (id),
  name          text not null check (length(trim(name)) between 1 and 120),
  user_id       uuid references public.profiles (id),
  job_title     text check (length(job_title) <= 80),
  monthly_kobo  bigint not null check (monthly_kobo > 0 and monthly_kobo < 100000000000),
  pay_day       integer not null default 28 check (pay_day between 1 and 31),
  started_on    date not null default current_date,
  active        boolean not null default true,
  note          text check (length(note) <= 300),
  created_at    timestamptz not null default now(),
  created_by    uuid references public.profiles (id) default app.current_user_id(),
  deleted_at    timestamptz,
  unique (farm_id, id)
);

create table public.salary_payments (
  id           uuid primary key,                      -- made on the device, so retries never double-pay
  farm_id      uuid not null,
  person_id    uuid not null,
  period       date not null check (extract(day from period) = 1),   -- the month paid for
  amount_kobo  bigint not null check (amount_kobo > 0),
  paid_on      date not null,
  method       text not null default 'transfer' check (method in ('transfer', 'cash', 'other')),
  note         text check (length(note) <= 300),
  expense_id   uuid references public.expenses (id),
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) default app.current_user_id(),
  deleted_at   timestamptz,
  foreign key (farm_id, person_id) references public.payroll_people (farm_id, id)
);
create unique index salary_payments_once on public.salary_payments (person_id, period) where deleted_at is null;
create index salary_payments_farm_period_idx on public.salary_payments (farm_id, period) where deleted_at is null;

alter table public.payroll_people  enable row level security;
alter table public.salary_payments enable row level security;
revoke all on public.payroll_people, public.salary_payments from anon, authenticated;
grant select, insert, update on public.payroll_people to authenticated;
grant select on public.salary_payments to authenticated;

create policy payroll_people_select on public.payroll_people for select to authenticated using (app.is_manager(farm_id));
create policy payroll_people_insert on public.payroll_people for insert to authenticated
  with check (app.is_manager(farm_id) and created_by = app.current_user_id() and deleted_at is null);
create policy payroll_people_update on public.payroll_people for update to authenticated
  using (app.is_manager(farm_id)) with check (app.is_manager(farm_id));
create policy salary_payments_select on public.salary_payments for select to authenticated using (app.is_manager(farm_id));

create trigger guard_identity before update on public.payroll_people
  for each row execute function app.guard_identity_columns();
create trigger audit after update or delete on public.payroll_people
  for each row execute function app.audit_row('farm_id');
create trigger audit after update or delete on public.salary_payments
  for each row execute function app.audit_row('farm_id');

-- The day pay falls due in a month (31 becomes the last day of short months).
create or replace function app.pay_date(p_month date, p_pay_day integer)
returns date
language sql
immutable
as $$
  select date_trunc('month', p_month)::date
         + (least(p_pay_day, extract(day from (date_trunc('month', p_month) + interval '1 month - 1 day'))::integer) - 1)
$$;

-- ---------------------------------------------------------------------------
-- A month's payroll: everyone active that month, with what is due and paid.
-- status: paid | overdue | due (within 3 days) | upcoming
-- ---------------------------------------------------------------------------
create or replace function app.payroll_month_core(p_farm uuid, p_month date)
returns table (
  person_id uuid, name text, job_title text, monthly_kobo bigint, due_on date, status text,
  payment_id uuid, paid_kobo bigint, paid_on date, method text
)
language sql
stable
security definer
set search_path = ''
as $$
  with m as (select date_trunc('month', p_month)::date as start, app.farm_today(p_farm) as today)
  select p.id, p.name, p.job_title, p.monthly_kobo,
         app.pay_date((select start from m), p.pay_day),
         case
           when s.id is not null then 'paid'
           when app.pay_date((select start from m), p.pay_day) < (select today from m) then 'overdue'
           when app.pay_date((select start from m), p.pay_day) <= (select today from m) + 3 then 'due'
           else 'upcoming'
         end,
         s.id, s.amount_kobo, s.paid_on, s.method
  from public.payroll_people p
  left join public.salary_payments s
    on s.person_id = p.id and s.period = (select start from m) and s.deleted_at is null
  where p.farm_id = p_farm and p.deleted_at is null
    and p.started_on <= ((select start from m) + interval '1 month - 1 day')::date
    and (p.active or s.id is not null)
  order by app.pay_date((select start from m), p.pay_day), p.name
$$;
revoke all on function app.payroll_month_core(uuid, date) from public;

create or replace function public.payroll_month(p_farm uuid, p_month date)
returns table (
  person_id uuid, name text, job_title text, monthly_kobo bigint, due_on date, status text,
  payment_id uuid, paid_kobo bigint, paid_on date, method text
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from app.payroll_month_core(p_farm, p_month) where app.is_manager(p_farm)
$$;

-- ---------------------------------------------------------------------------
-- Pay (tick Paid) and undo
-- ---------------------------------------------------------------------------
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
  v_expense uuid;
begin
  select * into v_p from public.payroll_people where id = p_person and deleted_at is null;
  if not found or not app.is_manager(v_p.farm_id) then
    raise exception 'Person not found' using errcode = '42501';
  end if;
  if exists (select 1 from public.salary_payments where id = p_id) then
    return; -- a retry
  end if;
  if exists (select 1 from public.salary_payments where person_id = p_person and period = v_period and deleted_at is null) then
    raise exception '% is already marked paid for %', v_p.name, to_char(v_period, 'FMMonth YYYY') using errcode = '22023';
  end if;
  if p_amount_kobo is null or p_amount_kobo <= 0 then
    raise exception 'Enter the amount paid' using errcode = '22023';
  end if;

  insert into public.expenses (farm_id, category, description, amount_kobo, spent_on, note, created_by)
  values (v_p.farm_id, 'Salaries', format('Salary: %s, %s', v_p.name, to_char(v_period, 'FMMonth YYYY')),
          p_amount_kobo, coalesce(p_paid_on, app.farm_today(v_p.farm_id)), nullif(trim(p_note), ''), v_me)
  returning id into v_expense;

  insert into public.salary_payments (id, farm_id, person_id, period, amount_kobo, paid_on, method, note, expense_id, created_by)
  values (p_id, v_p.farm_id, v_p.id, v_period, p_amount_kobo, coalesce(p_paid_on, app.farm_today(v_p.farm_id)),
          coalesce(nullif(p_method, ''), 'transfer'), nullif(trim(p_note), ''), v_expense, v_me);
end
$$;

create or replace function public.void_salary_payment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.salary_payments;
begin
  select * into v_s from public.salary_payments where id = p_id and deleted_at is null for update;
  if not found or not app.is_manager(v_s.farm_id) then
    raise exception 'Payment not found' using errcode = '42501';
  end if;
  update public.salary_payments set deleted_at = now() where id = v_s.id;
  if v_s.expense_id is not null then
    update public.expenses set deleted_at = now() where id = v_s.expense_id and deleted_at is null;
  end if;
end
$$;

revoke all on function public.payroll_month(uuid, date) from public, anon;
revoke all on function public.pay_salary(uuid, uuid, date, bigint, date, text, text) from public, anon;
revoke all on function public.void_salary_payment(uuid) from public, anon;
grant execute on function public.payroll_month(uuid, date) to authenticated;
grant execute on function public.pay_salary(uuid, uuid, date, bigint, date, text, text) to authenticated;
grant execute on function public.void_salary_payment(uuid) to authenticated;
