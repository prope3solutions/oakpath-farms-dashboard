-- Pay as you go: casual and daily labour is paid each time they work, not as a
-- monthly salary. Each payment is its own row (as many as you like in a month)
-- and also writes a "Labour" expense, so profit stays right.
--
-- People on the payroll now have a pay_type:
--   monthly      a fixed monthly salary (what was there before)
--   as_you_go    paid per day or per job; usual_kobo is just a handy default

alter table public.payroll_people
  add column pay_type text not null default 'monthly' check (pay_type in ('monthly', 'as_you_go')),
  add column usual_kobo bigint check (usual_kobo is null or (usual_kobo > 0 and usual_kobo < 100000000000));

-- as_you_go people have no monthly salary (0); monthly people still need one.
alter table public.payroll_people drop constraint payroll_people_monthly_kobo_check;
alter table public.payroll_people
  add constraint payroll_people_monthly_kobo_check
  check (monthly_kobo >= 0 and monthly_kobo < 100000000000 and (pay_type = 'as_you_go' or monthly_kobo > 0));

create table public.labour_payments (
  id           uuid primary key,                      -- made on the device, so retries never double-pay
  farm_id      uuid not null,
  person_id    uuid not null,
  paid_on      date not null,
  amount_kobo  bigint not null check (amount_kobo > 0 and amount_kobo < 100000000000),
  for_what     text check (length(for_what) <= 120),  -- e.g. "3 days weeding"
  method       text not null default 'cash' check (method in ('transfer', 'cash', 'other')),
  note         text check (length(note) <= 300),
  expense_id   uuid references public.expenses (id),
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) default app.current_user_id(),
  deleted_at   timestamptz,
  foreign key (farm_id, person_id) references public.payroll_people (farm_id, id)
);
create index labour_payments_farm_day_idx on public.labour_payments (farm_id, paid_on desc) where deleted_at is null;
create index labour_payments_person_idx on public.labour_payments (person_id, paid_on desc) where deleted_at is null;

alter table public.labour_payments enable row level security;
revoke all on public.labour_payments from anon, authenticated;
grant select on public.labour_payments to authenticated;
create policy labour_payments_select on public.labour_payments for select to authenticated using (app.is_manager(farm_id));
create trigger audit after update or delete on public.labour_payments
  for each row execute function app.audit_row('farm_id');

-- The monthly payroll only lists monthly people (pay-as-you-go have no "due").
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
    and p.pay_type = 'monthly'
    and p.started_on <= ((select start from m) + interval '1 month - 1 day')::date
    and (p.active or s.id is not null)
  order by app.pay_date((select start from m), p.pay_day), p.name
$$;
revoke all on function app.payroll_month_core(uuid, date) from public;

-- Pay someone for work done (any day; backdating is fine, not the future).
create or replace function public.pay_labour(
  p_id uuid,
  p_person uuid,
  p_amount_kobo bigint,
  p_paid_on date default null,
  p_method text default 'cash',
  p_for text default null,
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
  v_day date;
  v_expense uuid;
begin
  select * into v_p from public.payroll_people where id = p_person and deleted_at is null;
  if not found or not app.is_manager(v_p.farm_id) then
    raise exception 'Person not found' using errcode = '42501';
  end if;
  if exists (select 1 from public.labour_payments where id = p_id) then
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
  values (v_p.farm_id, 'Labour',
          case when nullif(trim(p_for), '') is null then format('Labour: %s', v_p.name)
               else format('Labour: %s, %s', v_p.name, trim(p_for)) end,
          p_amount_kobo, v_day, nullif(trim(p_note), ''), v_me)
  returning id into v_expense;

  insert into public.labour_payments (id, farm_id, person_id, paid_on, amount_kobo, for_what, method, note, expense_id, created_by)
  values (p_id, v_p.farm_id, v_p.id, v_day, p_amount_kobo, nullif(trim(p_for), ''),
          coalesce(nullif(p_method, ''), 'cash'), nullif(trim(p_note), ''), v_expense, v_me);
end
$$;

create or replace function public.void_labour_payment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_l public.labour_payments;
begin
  select * into v_l from public.labour_payments where id = p_id and deleted_at is null for update;
  if not found or not app.is_manager(v_l.farm_id) then
    raise exception 'Payment not found' using errcode = '42501';
  end if;
  update public.labour_payments set deleted_at = now() where id = v_l.id;
  if v_l.expense_id is not null then
    update public.expenses set deleted_at = now() where id = v_l.expense_id and deleted_at is null;
  end if;
end
$$;

revoke all on function public.pay_labour(uuid, uuid, bigint, date, text, text, text) from public, anon;
revoke all on function public.void_labour_payment(uuid) from public, anon;
grant execute on function public.pay_labour(uuid, uuid, bigint, date, text, text, text) to authenticated;
grant execute on function public.void_labour_payment(uuid) to authenticated;
