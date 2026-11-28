-- Platform onboarding: farms join by request, not self-serve sign-up.
--
--   1. A farmer fills in "Book a demo" on the public site  -> farm_requests row
--   2. A platform admin (Prope3) approves it                 -> farm + owner invite
--   3. The farmer opens the invite link, sets a password     -> owner of the farm
--   4. The owner invites their own staff (existing invites)
--
-- platform_admins and farm_requests are platform-level tables, so they have no
-- farm_id (a request exists before its farm does). Everything else stays
-- farm-scoped.

-- ---------------------------------------------------------------------------
-- Platform admins (added by hand with SQL; there is no screen for this)
-- ---------------------------------------------------------------------------
create table public.platform_admins (
  user_id     uuid primary key references public.profiles (id),
  created_at  timestamptz not null default now()
);

create or replace function app.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.platform_admins where user_id = app.current_user_id())
$$;

alter table public.platform_admins enable row level security;
-- Supabase grants every verb on new tables by default; take them back.
revoke all on public.platform_admins from anon, authenticated;
grant select on public.platform_admins to authenticated;
create policy platform_admins_select on public.platform_admins for select to authenticated
  using (user_id = app.current_user_id());

-- ---------------------------------------------------------------------------
-- Requests from the public "Book a demo" form
-- ---------------------------------------------------------------------------
create type public.farm_request_status as enum ('new', 'approved', 'declined');

create table public.farm_requests (
  id             uuid primary key default gen_random_uuid(),
  full_name      text not null check (length(trim(full_name)) between 1 and 120),
  farm_name      text not null check (length(trim(farm_name)) between 1 and 120),
  email          text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  phone          text not null check (length(phone) between 7 and 30),
  state          text not null check (length(state) between 1 and 60),
  city           text check (length(city) <= 80),
  farm_types     text[] not null default '{}' check (cardinality(farm_types) <= 12),
  team_size      text check (length(team_size) <= 30),
  color_primary  text check (color_primary ~ '^#[0-9A-Fa-f]{6}$'),
  color_accent   text check (color_accent  ~ '^#[0-9A-Fa-f]{6}$'),
  -- Path of an uploaded logo in the "logos" bucket, e.g. requests/<uuid>.png
  logo_path      text check (logo_path ~ '^requests/[0-9a-f-]{36}\.(png|jpg|jpeg|webp)$'),
  contact_via    text check (contact_via in ('whatsapp', 'phone', 'email')),
  best_time      text check (length(best_time) <= 80),
  message        text check (length(message) <= 1000),
  status         public.farm_request_status not null default 'new',
  farm_id        uuid references public.farms (id),
  invite_id      uuid references public.invites (id),
  reviewed_at    timestamptz,
  reviewed_by    uuid references public.profiles (id),
  created_at     timestamptz not null default now(),
  deleted_at     timestamptz
);
create index farm_requests_status_idx on public.farm_requests (status, created_at desc);

alter table public.farm_requests enable row level security;
revoke all on public.farm_requests from anon, authenticated;
-- Read-only for platform admins. Rows are written only by the functions below.
grant select on public.farm_requests to authenticated;
create policy farm_requests_select on public.farm_requests for select to authenticated
  using (app.is_platform_admin());

-- Anyone (signed out) can send a request. Light protection against floods:
-- one open request per email, and at most 30 new requests in 10 minutes.
create or replace function public.request_farm(
  p_full_name text, p_farm_name text, p_email text, p_phone text, p_state text, p_city text,
  p_farm_types text[], p_team_size text, p_color_primary text, p_color_accent text,
  p_contact_via text, p_best_time text, p_message text, p_logo_path text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.farm_requests where created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'Too many requests right now. Please try again in a few minutes.' using errcode = '54000';
  end if;

  -- Same person sending again: refresh their open request instead of adding one.
  update public.farm_requests set
    full_name = trim(p_full_name), farm_name = trim(p_farm_name), phone = trim(p_phone),
    state = trim(p_state), city = nullif(trim(p_city), ''), farm_types = coalesce(p_farm_types, '{}'),
    team_size = nullif(p_team_size, ''), color_primary = nullif(p_color_primary, ''),
    color_accent = nullif(p_color_accent, ''), contact_via = nullif(p_contact_via, ''),
    best_time = nullif(trim(p_best_time), ''), message = nullif(trim(p_message), ''),
    logo_path = coalesce(nullif(p_logo_path, ''), logo_path), created_at = now()
  where lower(email) = lower(trim(p_email)) and status = 'new' and deleted_at is null;
  if found then return; end if;

  insert into public.farm_requests (
    full_name, farm_name, email, phone, state, city, farm_types, team_size,
    color_primary, color_accent, contact_via, best_time, message, logo_path
  ) values (
    trim(p_full_name), trim(p_farm_name), lower(trim(p_email)), trim(p_phone), trim(p_state),
    nullif(trim(p_city), ''), coalesce(p_farm_types, '{}'), nullif(p_team_size, ''),
    nullif(p_color_primary, ''), nullif(p_color_accent, ''), nullif(p_contact_via, ''),
    nullif(trim(p_best_time), ''), nullif(trim(p_message), ''), nullif(p_logo_path, '')
  );
end
$$;

-- ---------------------------------------------------------------------------
-- Owner invites. Until now invites could never be for an owner. They still
-- can't from inside a farm; only approve_farm_request() makes one.
-- ---------------------------------------------------------------------------
alter table public.invites drop constraint invites_role_check;

drop policy invites_insert on public.invites;
create policy invites_insert on public.invites for insert to authenticated
  with check (app.is_owner(farm_id) and created_by = app.current_user_id()
              and role <> 'owner' and accepted_at is null and deleted_at is null);

drop policy invites_update on public.invites;
create policy invites_update on public.invites for update to authenticated
  using (app.is_owner(farm_id) and role <> 'owner')
  with check (app.is_owner(farm_id) and role <> 'owner');

-- Approve: create the farm with the requested name and colours, and an owner
-- invite for the requester's email. Returns the invite token for the link.
-- The admin may adjust the colours (e.g. to match the logo) and passes the
-- logo's public address. The admin is not made a member of the farm.
create or replace function public.approve_farm_request(
  p_request uuid,
  p_color_primary text default null,
  p_color_accent text default null,
  p_logo_url text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := app.current_user_id();
  v_req public.farm_requests;
  v_farm uuid;
  v_inv public.invites;
begin
  if not app.is_platform_admin() then
    raise exception 'Only platform admins can approve farms' using errcode = '42501';
  end if;

  select * into v_req from public.farm_requests
  where id = p_request and deleted_at is null for update;
  if not found then
    raise exception 'Request not found' using errcode = 'P0002';
  end if;

  -- Approving twice just hands back the same (or a fresh) link.
  if v_req.status = 'approved' then
    select * into v_inv from public.invites
    where id = v_req.invite_id and accepted_at is null and deleted_at is null and expires_at > now();
    if found then return v_inv.token; end if;
    if v_req.farm_id is null then
      raise exception 'This request has no farm' using errcode = 'P0002';
    end if;
    update public.invites set deleted_at = now() where id = v_req.invite_id and accepted_at is null;
    if exists (select 1 from public.memberships where farm_id = v_req.farm_id and role = 'owner' and deleted_at is null) then
      raise exception 'The owner has already joined this farm.' using errcode = 'P0001';
    end if;
    insert into public.invites (farm_id, email, role, created_by)
    values (v_req.farm_id, v_req.email, 'owner', v_me) returning * into v_inv;
    update public.farm_requests set invite_id = v_inv.id where id = v_req.id;
    return v_inv.token;
  end if;

  if p_logo_url is not null and (p_logo_url !~ '^(https?://|/)\S+$' or length(p_logo_url) > 500) then
    raise exception 'Logo address is not valid' using errcode = '22023';
  end if;

  insert into public.farms (name, color_primary, color_accent, logo_url, created_by)
  values (v_req.farm_name,
          coalesce(nullif(p_color_primary, ''), v_req.color_primary),
          coalesce(nullif(p_color_accent, ''), v_req.color_accent),
          nullif(p_logo_url, ''), v_me)
  returning id into v_farm;

  insert into public.invites (farm_id, email, role, job_title, created_by, expires_at)
  values (v_farm, v_req.email, 'owner', 'Owner', v_me, now() + interval '30 days')
  returning * into v_inv;

  update public.farm_requests
  set status = 'approved', farm_id = v_farm, invite_id = v_inv.id, reviewed_at = now(), reviewed_by = v_me
  where id = v_req.id;

  return v_inv.token;
end
$$;

create or replace function public.decline_farm_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not app.is_platform_admin() then
    raise exception 'Only platform admins can decline requests' using errcode = '42501';
  end if;
  update public.farm_requests
  set status = 'declined', reviewed_at = now(), reviewed_by = app.current_user_id()
  where id = p_request and status = 'new' and deleted_at is null;
  if not found then
    raise exception 'Request not found or already handled' using errcode = 'P0002';
  end if;
end
$$;

-- The admin screen needs to show the link again for approved requests.
create or replace function public.farm_request_invites()
returns table (request_id uuid, token uuid, accepted boolean, expires_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, i.token, i.accepted_at is not null, i.expires_at
  from public.farm_requests r
  join public.invites i on i.id = r.invite_id
  where app.is_platform_admin() and r.deleted_at is null and i.deleted_at is null
$$;

-- ---------------------------------------------------------------------------
-- Farms are no longer self-serve. create_farm stays for platform admins.
-- ---------------------------------------------------------------------------
create or replace function public.create_farm(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me uuid := app.current_user_id();
  v_farm uuid;
begin
  if not app.is_platform_admin() then
    raise exception 'New farms are set up by the platform team. Book a demo to get started.' using errcode = '42501';
  end if;

  insert into public.farms (name, created_by) values (trim(p_name), v_me)
  returning id into v_farm;

  insert into public.memberships (farm_id, user_id, role, created_by)
  values (v_farm, v_me, 'owner', v_me);

  return v_farm;
end
$$;

revoke all on function public.request_farm(text, text, text, text, text, text, text[], text, text, text, text, text, text, text) from public;
revoke all on function public.approve_farm_request(uuid, text, text, text) from public, anon;
revoke all on function public.decline_farm_request(uuid) from public, anon;
revoke all on function public.farm_request_invites() from public, anon;
grant execute on function public.request_farm(text, text, text, text, text, text, text[], text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.approve_farm_request(uuid, text, text, text) to authenticated;
grant execute on function public.decline_farm_request(uuid) to authenticated;
grant execute on function public.farm_request_invites() to authenticated;
