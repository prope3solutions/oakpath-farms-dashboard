-- Core schema for the farm app.
--
-- Plain Postgres only. Nothing in this file depends on Supabase. The one
-- provider-specific piece (copying new login users into `profiles`) lives in
-- its own adapter migration so a provider swap touches one file.
--
-- Conventions
--   * Every farm-owned table has farm_id, created_at, created_by, deleted_at.
--   * `farms` is the tenant itself (its id is the farm_id) and `profiles` is a
--     person who may belong to several farms, so neither carries a farm_id.
--   * Money is stored in kobo as bigint. Never floats.
--   * Rows are soft deleted (deleted_at). Hard deletes are not allowed by RLS.
--   * Child rows reference parents through (farm_id, id) composite keys so a
--     row can never point at another farm's data.

create extension if not exists pgcrypto;

create schema if not exists app;
comment on schema app is 'Internal helpers used by RLS policies and triggers. Not exposed over the API.';

-- ---------------------------------------------------------------------------
-- Identity: who is making this request?
-- Reads the standard JWT claim settings that PostgREST sets per request.
-- Every policy calls this instead of a provider function, so swapping the
-- auth provider means changing this one function.
-- ---------------------------------------------------------------------------
create or replace function app.current_user_id()
returns uuid
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'
  )::uuid
$$;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.farm_role as enum ('owner', 'manager', 'worker');
create type public.movement_kind as enum ('in', 'out', 'adjust');
create type public.field_stage as enum ('growing', 'ready', 'fallow', 'attention');
create type public.livestock_status as enum ('healthy', 'watch', 'attention');
create type public.sale_status as enum ('pending', 'paid', 'delivered');
create type public.task_priority as enum ('high', 'medium', 'low');
create type public.audit_action as enum ('update', 'delete', 'restore', 'hard_delete');

-- ---------------------------------------------------------------------------
-- People and farms
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key,              -- same id as the login user
  email       text not null,
  full_name   text not null default '',
  phone       text,
  created_at  timestamptz not null default now(),
  created_by  uuid,
  deleted_at  timestamptz
);
create unique index profiles_email_key on public.profiles (lower(email));

create table public.farms (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (length(trim(name)) between 1 and 120),
  -- Branding. Components read these instead of hard-coding a farm's look.
  logo_url       text,
  color_primary  text check (color_primary ~ '^#[0-9A-Fa-f]{6}$'),
  color_accent   text check (color_accent  ~ '^#[0-9A-Fa-f]{6}$'),
  currency       text not null default 'NGN',
  timezone       text not null default 'Africa/Lagos',
  created_at     timestamptz not null default now(),
  created_by     uuid references public.profiles (id),
  deleted_at     timestamptz
);

create table public.memberships (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null references public.farms (id),
  user_id     uuid not null references public.profiles (id),
  role        public.farm_role not null,
  job_title   text,                         -- e.g. "Poultry attendant"
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) default app.current_user_id(),
  deleted_at  timestamptz,
  unique (farm_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id) where deleted_at is null;

-- Staff invites. The owner shares the link (e.g. on WhatsApp); the invited
-- person signs up with the same email and accepts it.
create table public.invites (
  id           uuid primary key default gen_random_uuid(),
  farm_id      uuid not null references public.farms (id),
  email        text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  role         public.farm_role not null check (role <> 'owner'),
  job_title    text,
  token        uuid not null unique default gen_random_uuid(),
  expires_at   timestamptz not null default now() + interval '14 days',
  accepted_at  timestamptz,
  accepted_by  uuid references public.profiles (id),
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) default app.current_user_id(),
  deleted_at   timestamptz
);
create index invites_farm_idx on public.invites (farm_id);
create unique index invites_open_email_key on public.invites (farm_id, lower(email))
  where accepted_at is null and deleted_at is null;

-- ---------------------------------------------------------------------------
-- Things on the farm (user-defined; nothing about crops or animals is fixed)
-- ---------------------------------------------------------------------------
create table public.fields (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null references public.farms (id),
  name        text not null check (length(trim(name)) between 1 and 60),   -- e.g. "A1"
  crop        text,
  area_ha     numeric(10, 2) check (area_ha >= 0),
  stage       public.field_stage not null default 'growing',
  planted_on  date,
  harvest_on  date,
  issue       text,                         -- shown when stage = 'attention'
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) default app.current_user_id(),
  deleted_at  timestamptz,
  unique (farm_id, id)
);
create unique index fields_name_key on public.fields (farm_id, lower(name)) where deleted_at is null;

create table public.livestock_groups (
  id          uuid primary key default gen_random_uuid(),
  farm_id     uuid not null references public.farms (id),
  name        text not null check (length(trim(name)) between 1 and 80),   -- e.g. "Layer house 1"
  kind        text not null check (length(trim(kind)) between 1 and 60),   -- e.g. "Layers"
  head_count  integer not null default 0 check (head_count >= 0),
  status      public.livestock_status not null default 'healthy',
  notes       text,
  created_at  timestamptz not null default now(),
  created_by  uuid references public.profiles (id) default app.current_user_id(),
  deleted_at  timestamptz,
  unique (farm_id, id)
);
create unique index livestock_groups_name_key on public.livestock_groups (farm_id, lower(name)) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Inventory: items plus a ledger. Stock on hand is always the sum of
-- movements; there is deliberately no quantity column on the item.
-- ---------------------------------------------------------------------------
create table public.inventory_items (
  id             uuid primary key default gen_random_uuid(),
  farm_id        uuid not null references public.farms (id),
  name           text not null check (length(trim(name)) between 1 and 80),
  unit           text not null check (length(trim(unit)) between 1 and 40),  -- e.g. "25 kg bags"
  reorder_level  numeric(14, 3) not null default 0 check (reorder_level >= 0),
  created_at     timestamptz not null default now(),
  created_by     uuid references public.profiles (id) default app.current_user_id(),
  deleted_at     timestamptz,
  unique (farm_id, id)
);
create unique index inventory_items_name_key on public.inventory_items (farm_id, lower(name)) where deleted_at is null;

create table public.stock_movements (
  id           uuid primary key default gen_random_uuid(),
  farm_id      uuid not null,
  item_id      uuid not null,
  kind         public.movement_kind not null,
  -- 'in' and 'out' are always positive amounts; the sign comes from the kind.
  -- 'adjust' is signed (a stock count correction, + or -).
  quantity     numeric(14, 3) not null check (quantity <> 0),
  note         text check (length(note) <= 500),
  occurred_at  timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) default app.current_user_id(),
  deleted_at   timestamptz,
  foreign key (farm_id, item_id) references public.inventory_items (farm_id, id),
  check (kind = 'adjust' or quantity > 0)
);
create index stock_movements_item_idx on public.stock_movements (farm_id, item_id, occurred_at desc) where deleted_at is null;
create index stock_movements_creator_idx on public.stock_movements (created_by, occurred_at desc);

-- ---------------------------------------------------------------------------
-- Money in and out
-- ---------------------------------------------------------------------------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  farm_id          uuid not null references public.farms (id),
  name             text not null check (length(trim(name)) between 1 and 80),  -- e.g. "Eggs"
  unit             text not null check (length(trim(unit)) between 1 and 40),  -- e.g. "crate of 30"
  unit_price_kobo  bigint not null default 0 check (unit_price_kobo >= 0),
  created_at       timestamptz not null default now(),
  created_by       uuid references public.profiles (id) default app.current_user_id(),
  deleted_at       timestamptz,
  unique (farm_id, id)
);
create unique index products_name_key on public.products (farm_id, lower(name)) where deleted_at is null;

create table public.sales (
  id               uuid primary key default gen_random_uuid(),
  farm_id          uuid not null,
  product_id       uuid not null,
  customer_name    text check (length(customer_name) <= 120),
  quantity         numeric(14, 3) not null check (quantity > 0),
  unit_price_kobo  bigint not null check (unit_price_kobo >= 0),
  amount_kobo      bigint not null check (amount_kobo >= 0),
  status           public.sale_status not null default 'pending',
  sold_on          date not null default current_date,
  due_on           date,                    -- unpaid after this date = overdue
  note             text check (length(note) <= 500),
  created_at       timestamptz not null default now(),
  created_by       uuid references public.profiles (id) default app.current_user_id(),
  deleted_at       timestamptz,
  foreign key (farm_id, product_id) references public.products (farm_id, id)
);
create index sales_farm_date_idx on public.sales (farm_id, sold_on desc) where deleted_at is null;
create index sales_creator_idx on public.sales (created_by, sold_on desc);

create table public.expenses (
  id           uuid primary key default gen_random_uuid(),
  farm_id      uuid not null references public.farms (id),
  category     text not null check (length(trim(category)) between 1 and 60),  -- user-defined
  description  text not null check (length(trim(description)) between 1 and 200),
  amount_kobo  bigint not null check (amount_kobo > 0),
  spent_on     date not null default current_date,
  note         text check (length(note) <= 500),
  created_at   timestamptz not null default now(),
  created_by   uuid references public.profiles (id) default app.current_user_id(),
  deleted_at   timestamptz
);
create index expenses_farm_date_idx on public.expenses (farm_id, spent_on desc) where deleted_at is null;
create index expenses_creator_idx on public.expenses (created_by, spent_on desc);

-- ---------------------------------------------------------------------------
-- Work
-- ---------------------------------------------------------------------------
create table public.tasks (
  id                  uuid primary key default gen_random_uuid(),
  farm_id             uuid not null references public.farms (id),
  title               text not null check (length(trim(title)) between 1 and 200),
  assigned_to         uuid,
  field_id            uuid,
  livestock_group_id  uuid,
  due_at              timestamptz,
  priority            public.task_priority not null default 'medium',
  done_at             timestamptz,
  done_by             uuid references public.profiles (id),
  note                text check (length(note) <= 500),
  created_at          timestamptz not null default now(),
  created_by          uuid references public.profiles (id) default app.current_user_id(),
  deleted_at          timestamptz,
  foreign key (farm_id, assigned_to) references public.memberships (farm_id, user_id),
  foreign key (farm_id, field_id) references public.fields (farm_id, id),
  foreign key (farm_id, livestock_group_id) references public.livestock_groups (farm_id, id),
  check ((done_at is null) = (done_by is null))
);
create index tasks_farm_open_idx on public.tasks (farm_id, due_at) where deleted_at is null and done_at is null;
create index tasks_assignee_idx on public.tasks (assigned_to) where deleted_at is null;

-- ---------------------------------------------------------------------------
-- Audit log. Written only by triggers (see the RLS migration).
-- ---------------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  farm_id     uuid not null references public.farms (id),
  table_name  text not null,
  row_id      uuid not null,
  action      public.audit_action not null,
  old_data    jsonb,
  new_data    jsonb,
  created_at  timestamptz not null default now(),
  created_by  uuid,                         -- null when changed by a migration or admin
  deleted_at  timestamptz
);
create index audit_log_farm_idx on public.audit_log (farm_id, created_at desc);
create index audit_log_row_idx on public.audit_log (table_name, row_id);

-- ---------------------------------------------------------------------------
-- Small data triggers
-- ---------------------------------------------------------------------------

-- A sale's total is quantity x unit price unless the caller gives one.
create or replace function app.sales_fill_amount()
returns trigger
language plpgsql
as $$
begin
  if new.amount_kobo is null
     or (tg_op = 'UPDATE' and new.amount_kobo = old.amount_kobo) then
    new.amount_kobo := round(new.quantity * new.unit_price_kobo);
  end if;
  return new;
end
$$;

create trigger sales_fill_amount
  before insert or update of quantity, unit_price_kobo on public.sales
  for each row execute function app.sales_fill_amount();
