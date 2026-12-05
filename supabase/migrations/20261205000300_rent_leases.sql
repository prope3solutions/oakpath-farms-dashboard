-- Rent and lease tracking, for farms that do not own their land or buildings.
--
--   leases          what is rented, who from, how much, how often, start and end
--   lease_payments  one row per rent period paid. Paying also writes a "Rent"
--                   expense, so profit stays right.
--
-- Rent periods are worked out, not stored: starts_on + 0, 1, 2 ... periods
-- (a month, three months or a year each). The next unpaid period is the one
-- that is due. Owners and managers only.

create table public.leases (
  id              uuid primary key default gen_random_uuid(),
  farm_id         uuid not null references public.farms (id),
  name            text not null check (length(trim(name)) between 1 and 120),   -- e.g. "Farm land, Ikorodu"
  landlord        text check (length(landlord) <= 120),
  landlord_phone  text check (length(landlord_phone) <= 30),
  amount_kobo     bigint not null check (amount_kobo > 0 and amount_kobo < 100000000000),   -- per period
  frequency       text not null default 'yearly' check (frequency in ('monthly', 'quarterly', 'yearly')),
  starts_on       date not null,
  ends_on         date,
  note            text check (length(note) <= 500),
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  created_by      uuid references public.profiles (id) default app.current_user_id(),
  deleted_at      timestamptz,
  unique (farm_id, id),
  check (ends_on is null or ends_on >= starts_on)
);

create table public.lease_payments (
  id            uuid primary key,                     -- made on the device, so retries never double-pay
  farm_id       uuid not null,
  lease_id      uuid not null,
  period_start  date not null,                        -- which rent period this pays for
  amount_kobo   bigint not null check (amount_kobo > 0 and amount_kobo < 100000000000),
  paid_on       date not null,
  method        text not null default 'transfer' check (method in ('transfer', 'cash', 'other')),
  note          text check (length(note) <= 300),
  expense_id    uuid references public.expenses (id),
  created_at    timestamptz not null default now(),
  created_by    uuid references public.profiles (id) default app.current_user_id(),
  deleted_at    timestamptz,
  foreign key (farm_id, lease_id) references public.leases (farm_id, id)
);
create unique index lease_payments_once on public.lease_payments (lease_id, period_start) where deleted_at is null;
create index lease_payments_farm_idx on public.lease_payments (farm_id, paid_on desc) where deleted_at is null;

alter table public.leases enable row level security;
alter table public.lease_payments enable row level security;
revoke all on public.leases, public.lease_payments from anon, authenticated;
grant select, insert, update on public.leases to authenticated;
grant select on public.lease_payments to authenticated;

create policy leases_select on public.leases for select to authenticated using (app.is_manager(farm_id));
create policy leases_insert on public.leases for insert to authenticated
  with check (app.is_manager(farm_id) and created_by = app.current_user_id() and deleted_at is null);
create policy leases_update on public.leases for update to authenticated
  using (app.is_manager(farm_id)) with check (app.is_manager(farm_id));
create policy lease_payments_select on public.lease_payments for select to authenticated using (app.is_manager(farm_id));

create trigger guard_identity before update on public.leases
  for each row execute function app.guard_identity_columns();
create trigger audit after update or delete on public.leases
  for each row execute function app.audit_row('farm_id');
create trigger audit after update or delete on public.lease_payments
  for each row execute function app.audit_row('farm_id');

create function app.lease_step(p_frequency text)
returns interval
language sql
immutable
as $$
  select case p_frequency when 'monthly' then interval '1 month' when 'quarterly' then interval '3 months' else interval '1 year' end
$$;

-- Every active lease with its next unpaid rent period and how urgent it is.
-- status: overdue | due (within 14 days) | upcoming | paid_up (nothing left to pay) | ended
create or replace function app.lease_status_core(p_farm uuid)
returns table (
  lease_id uuid, name text, landlord text, landlord_phone text, amount_kobo bigint, frequency text,
  starts_on date, ends_on date, note text, status text, next_due date, last_paid_on date, paid_kobo_year bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  with t as (select app.farm_today(p_farm) as today)
  select l.id, l.name, l.landlord, l.landlord_phone, l.amount_kobo, l.frequency, l.starts_on, l.ends_on, l.note,
         case
           when n.period_start is null and l.ends_on is not null and l.ends_on < (select today from t) then 'ended'
           when n.period_start is null then 'paid_up'
           when n.period_start < (select today from t) then 'overdue'
           when n.period_start <= (select today from t) + 14 then 'due'
           else 'upcoming'
         end,
         n.period_start,
         (select max(lp.paid_on) from public.lease_payments lp where lp.lease_id = l.id and lp.deleted_at is null),
         (select coalesce(sum(lp.amount_kobo), 0)::bigint from public.lease_payments lp
           where lp.lease_id = l.id and lp.deleted_at is null
             and lp.paid_on >= date_trunc('year', (select today from t))::date)
  from public.leases l
  left join lateral (
    select (l.starts_on + k * app.lease_step(l.frequency))::date as period_start
    from generate_series(0, 600) k
    where (l.starts_on + k * app.lease_step(l.frequency))::date <= coalesce(l.ends_on, (select today from t) + 400)
      and not exists (
        select 1 from public.lease_payments lp
        where lp.lease_id = l.id and lp.period_start = (l.starts_on + k * app.lease_step(l.frequency))::date and lp.deleted_at is null)
    order by k limit 1
  ) n on true
  where l.farm_id = p_farm and l.deleted_at is null and l.active
  order by
    case when n.period_start is null then 1 else 0 end,
    n.period_start, l.name
$$;
revoke all on function app.lease_status_core(uuid) from public;

create or replace function public.lease_status(p_farm uuid)
returns table (
  lease_id uuid, name text, landlord text, landlord_phone text, amount_kobo bigint, frequency text,
  starts_on date, ends_on date, note text, status text, next_due date, last_paid_on date, paid_kobo_year bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select * from app.lease_status_core(p_farm) where app.is_manager(p_farm)
$$;

-- Mark a rent period paid (any past date; not the future).
create or replace function public.pay_lease(
  p_id uuid,
  p_lease uuid,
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
  v_l public.leases;
  v_day date;
  v_expense uuid;
begin
  select * into v_l from public.leases where id = p_lease and deleted_at is null;
  if not found or not app.is_manager(v_l.farm_id) then
    raise exception 'Lease not found' using errcode = '42501';
  end if;
  if exists (select 1 from public.lease_payments where id = p_id) then
    return; -- a retry
  end if;
  if not exists (select 1 from generate_series(0, 600) k where (v_l.starts_on + k * app.lease_step(v_l.frequency))::date = p_period) then
    raise exception 'That is not one of this lease''s rent dates' using errcode = '22023';
  end if;
  if exists (select 1 from public.lease_payments where lease_id = p_lease and period_start = p_period and deleted_at is null) then
    raise exception 'Rent for % is already marked paid', to_char(p_period, 'FMDD Mon YYYY') using errcode = '22023';
  end if;
  if p_amount_kobo is null or p_amount_kobo <= 0 then
    raise exception 'Enter the amount paid' using errcode = '22023';
  end if;
  v_day := coalesce(p_paid_on, app.farm_today(v_l.farm_id));
  if v_day > app.farm_today(v_l.farm_id) then
    raise exception 'The date cannot be in the future' using errcode = '22023';
  end if;

  insert into public.expenses (farm_id, category, description, amount_kobo, spent_on, note, created_by)
  values (v_l.farm_id, 'Rent', format('Rent: %s, from %s', v_l.name, to_char(p_period, 'FMDD Mon YYYY')),
          p_amount_kobo, v_day, nullif(trim(p_note), ''), v_me)
  returning id into v_expense;

  insert into public.lease_payments (id, farm_id, lease_id, period_start, amount_kobo, paid_on, method, note, expense_id, created_by)
  values (p_id, v_l.farm_id, v_l.id, p_period, p_amount_kobo, v_day,
          coalesce(nullif(p_method, ''), 'transfer'), nullif(trim(p_note), ''), v_expense, v_me);
end
$$;

create or replace function public.void_lease_payment(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_p public.lease_payments;
begin
  select * into v_p from public.lease_payments where id = p_id and deleted_at is null for update;
  if not found or not app.is_manager(v_p.farm_id) then
    raise exception 'Payment not found' using errcode = '42501';
  end if;
  update public.lease_payments set deleted_at = now() where id = v_p.id;
  if v_p.expense_id is not null then
    update public.expenses set deleted_at = now() where id = v_p.expense_id and deleted_at is null;
  end if;
end
$$;

revoke all on function public.lease_status(uuid) from public, anon;
revoke all on function public.pay_lease(uuid, uuid, date, bigint, date, text, text) from public, anon;
revoke all on function public.void_lease_payment(uuid) from public, anon;
grant execute on function public.lease_status(uuid) to authenticated;
grant execute on function public.pay_lease(uuid, uuid, date, bigint, date, text, text) to authenticated;
grant execute on function public.void_lease_payment(uuid) to authenticated;
