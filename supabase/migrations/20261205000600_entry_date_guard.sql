-- One rule for the day an entry is for, enforced in the database so no screen
-- (or a hand-made request) can get around it: never in the future; staff may go
-- back 7 days, owners and managers a year (app.entry_date).
--
-- It applies to money and stock rows typed in through the app. Maintenance and
-- seed scripts (no signed-in user) are left alone.

create or replace function app.guard_entry_date()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_day date;
begin
  if app.current_user_id() is null then
    return new;
  end if;
  -- Separate branches: each table has a different column, so one expression cannot name them all.
  if tg_table_name = 'sales' then
    v_day := new.sold_on;
  elsif tg_table_name = 'expenses' then
    v_day := new.spent_on;
  else
    v_day := (new.occurred_at at time zone (select timezone from public.farms where id = new.farm_id))::date;
  end if;
  perform app.entry_date(new.farm_id, v_day);
  return new;
end
$$;
revoke all on function app.guard_entry_date() from public;

create trigger entry_date before insert on public.sales
  for each row execute function app.guard_entry_date();
create trigger entry_date before insert on public.expenses
  for each row execute function app.guard_entry_date();
create trigger entry_date before insert on public.stock_movements
  for each row execute function app.guard_entry_date();
