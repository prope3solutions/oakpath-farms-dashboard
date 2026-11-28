-- Daily reminder emails (salaries due, vaccines due) to each farm's owners.
--
-- A scheduled job (Vercel Cron) calls the app once a day. The app asks the
-- database what is due with due_reminders(key). There is no signed-in user,
-- and the app never uses the service-role key, so instead the function checks
-- a secret: only its SHA-256 hash is stored, in the private app schema (not
-- reachable through the API). Wrong or missing key: no rows.
--
-- Set the key once per database (same value as CRON_SECRET in the app):
--   insert into app.cron_keys (key_hash)
--   values (encode(sha256(convert_to('<the secret>', 'UTF8')), 'hex'));

create table app.cron_keys (
  key_hash    text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  created_at  timestamptz not null default now()
);
revoke all on app.cron_keys from public, anon, authenticated;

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
           jsonb_agg(jsonb_build_object('name', p.name, 'amount_kobo', p.monthly_kobo, 'due_on', p.due_on, 'status', p.status)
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
