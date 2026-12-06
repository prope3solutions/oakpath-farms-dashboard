-- RLS test: proves farms cannot see each other, and that roles behave.
--
-- Plain SQL, no extensions. Runs inside one transaction and rolls back, so it
-- leaves no data behind. Any failed check aborts with "FAIL: ...".
--
--   npm run db:test
--
-- Cast:
--   Farm A: owner OA, manager MA, workers WA and WA2
--   Farm B: owner OB, worker WB
--   NEW:    signed up but not in any farm yet

\set ON_ERROR_STOP on
\set QUIET on
\pset tuples_only on
-- Hide query results; the checks report through NOTICE lines.
\o /dev/null

begin;

-- Switch "who am I" the same way the API does for a signed-in request.
\set as_postgres 'reset role; set local request.jwt.claims to '''';'
\set as_anon     'reset role; set local role anon; set local request.jwt.claims to '''';'
\set as_OA  'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000a1"}'';'
\set as_MA  'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000a2"}'';'
\set as_WA  'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000a3"}'';'
\set as_WA2 'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000a4"}'';'
\set as_OB  'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000b1"}'';'
\set as_WB  'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000b2"}'';'
\set as_NEW 'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000c1"}'';'

-- Assertion helper (temporary, disappears with the session).
create function pg_temp.ok(passed boolean, label text) returns void
language plpgsql as $$
begin
  if not coalesce(passed, false) then
    raise exception 'FAIL: %', label;
  end if;
  raise notice 'ok - %', label;
end
$$;

-- Runs a statement that must be refused (permission or policy error).
create function pg_temp.refused(stmt text, label text) returns void
language plpgsql as $$
begin
  execute stmt;
  raise exception 'FAIL: % (statement was allowed)', label;
exception
  when insufficient_privilege or check_violation or foreign_key_violation
       or no_data_found or raise_exception or invalid_parameter_value then
    if sqlerrm like 'FAIL:%' then raise; end if;
    raise notice 'ok - % (refused: %)', label, sqlerrm;
end
$$;

-- Runs an UPDATE that RLS must filter down to zero rows.
create function pg_temp.no_rows(stmt text, label text) returns void
language plpgsql as $$
declare n integer;
begin
  execute stmt;
  get diagnostics n = row_count;
  perform pg_temp.ok(n = 0, label || format(' (%s rows changed)', n));
end
$$;

grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Fixtures (as the database owner, bypassing RLS)
-- ---------------------------------------------------------------------------
:as_postgres

insert into public.profiles (id, email, full_name) values
  ('00000000-0000-0000-0000-0000000000a1', 'oa@test.local',  'Owner A'),
  ('00000000-0000-0000-0000-0000000000a2', 'ma@test.local',  'Manager A'),
  ('00000000-0000-0000-0000-0000000000a3', 'wa@test.local',  'Worker A'),
  ('00000000-0000-0000-0000-0000000000a4', 'wa2@test.local', 'Worker A2'),
  ('00000000-0000-0000-0000-0000000000b1', 'ob@test.local',  'Owner B'),
  ('00000000-0000-0000-0000-0000000000b2', 'wb@test.local',  'Worker B'),
  ('00000000-0000-0000-0000-0000000000c1', 'new@test.local', 'New person');

insert into public.farms (id, name) values
  ('f0000000-0000-0000-0000-00000000000a', 'Test Farm A'),
  ('f0000000-0000-0000-0000-00000000000b', 'Test Farm B');

insert into public.memberships (farm_id, user_id, role) values
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'owner'),
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'manager'),
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3', 'worker'),
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a4', 'worker'),
  ('f0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'owner'),
  ('f0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b2', 'worker');

insert into public.inventory_items (id, farm_id, name, unit, reorder_level) values
  ('10000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-00000000000a', 'Layer mash', 'bags', 50),
  ('10000000-0000-0000-0000-00000000000b', 'f0000000-0000-0000-0000-00000000000b', 'Fish feed',  'bags', 5);

insert into public.products (id, farm_id, name, unit, unit_price_kobo) values
  ('20000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-00000000000a', 'Eggs',    'crate', 480000),
  ('20000000-0000-0000-0000-00000000000b', 'f0000000-0000-0000-0000-00000000000b', 'Catfish', 'kg',    380000);

insert into public.stock_movements (id, farm_id, item_id, kind, quantity, created_by) values
  ('30000000-0000-0000-0000-0000000000a3', 'f0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'in',  60, '00000000-0000-0000-0000-0000000000a3'),
  ('30000000-0000-0000-0000-0000000000a4', 'f0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'out', 18, '00000000-0000-0000-0000-0000000000a4'),
  ('30000000-0000-0000-0000-0000000000b2', 'f0000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b', 'in',  30, '00000000-0000-0000-0000-0000000000b2');

insert into public.sales (farm_id, product_id, quantity, unit_price_kobo, created_by) values
  ('f0000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 10, 480000, '00000000-0000-0000-0000-0000000000a3'),
  ('f0000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 5,  480000, '00000000-0000-0000-0000-0000000000a4'),
  ('f0000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 20, 380000, '00000000-0000-0000-0000-0000000000b2');

insert into public.expenses (farm_id, category, description, amount_kobo, created_by) values
  ('f0000000-0000-0000-0000-00000000000a', 'Feed', 'Layer mash', 31200000, '00000000-0000-0000-0000-0000000000a2'),
  ('f0000000-0000-0000-0000-00000000000b', 'Feed', 'Fish feed',  22500000, '00000000-0000-0000-0000-0000000000b1');

insert into public.tasks (id, farm_id, title, assigned_to, created_by) values
  ('40000000-0000-0000-0000-0000000000a3', 'f0000000-0000-0000-0000-00000000000a', 'Crate eggs',   '00000000-0000-0000-0000-0000000000a3', '00000000-0000-0000-0000-0000000000a1'),
  ('40000000-0000-0000-0000-0000000000a4', 'f0000000-0000-0000-0000-00000000000a', 'Repair drip',  '00000000-0000-0000-0000-0000000000a4', '00000000-0000-0000-0000-0000000000a1'),
  ('40000000-0000-0000-0000-0000000000b2', 'f0000000-0000-0000-0000-00000000000b', 'Check pond',   '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000b1');

-- ---------------------------------------------------------------------------
-- 1. Farm B's owner cannot read or touch farm A
-- ---------------------------------------------------------------------------
\echo '--- Farm B owner vs farm A'
:as_OB
select pg_temp.ok((select count(*) from public.farms where id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A');
select pg_temp.ok((select count(*) from public.memberships where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A memberships');
select pg_temp.ok((select count(*) from public.inventory_items where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A items');
select pg_temp.ok((select count(*) from public.stock_movements where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A stock movements');
select pg_temp.ok((select count(*) from public.products where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A products');
select pg_temp.ok((select count(*) from public.sales where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A sales');
select pg_temp.ok((select count(*) from public.expenses where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A expenses');
select pg_temp.ok((select count(*) from public.tasks where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'OB cannot see farm A tasks');
select pg_temp.ok((select count(*) from public.profiles where id = '00000000-0000-0000-0000-0000000000a3') = 0, 'OB cannot see farm A staff profiles');
select pg_temp.ok((select count(*) from public.stock_levels('f0000000-0000-0000-0000-00000000000a')) = 0, 'OB gets no farm A stock levels');
select pg_temp.ok((select count(*) from public.period_totals('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 0, 'OB gets no farm A totals');
select pg_temp.ok((select count(*) from public.monthly_totals('f0000000-0000-0000-0000-00000000000a')) = 0, 'OB gets no farm A monthly totals');
select pg_temp.ok((select count(*) from public.overview_alerts('f0000000-0000-0000-0000-00000000000a')) = 0, 'OB gets no farm A alerts');
select pg_temp.ok((select count(*) from public.nav_counts('f0000000-0000-0000-0000-00000000000a')) = 0, 'OB gets no farm A nav counts');
select pg_temp.ok((select count(*) from public.sales_summary('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 0, 'OB gets no farm A sales summary');
select pg_temp.ok((select count(*) from public.expenses_by_category('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 0, 'OB gets no farm A expense categories');
select pg_temp.ok((select count(*) from public.field_summary('f0000000-0000-0000-0000-00000000000a')) = 0, 'OB gets no farm A field summary');
select pg_temp.ok((select count(*) from public.stock_movements) = 1, 'OB sees exactly farm B''s one movement');

select pg_temp.refused($$insert into public.stock_movements (farm_id, item_id, kind, quantity)
  values ('f0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'out', 5)$$,
  'OB cannot add a movement to farm A');
select pg_temp.refused($$insert into public.stock_movements (farm_id, item_id, kind, quantity)
  values ('f0000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000a', 'out', 5)$$,
  'OB cannot point a farm B movement at a farm A item');
select pg_temp.no_rows($$update public.inventory_items set reorder_level = 0
  where farm_id = 'f0000000-0000-0000-0000-00000000000a'$$, 'OB cannot edit farm A items');
select pg_temp.no_rows($$update public.farms set name = 'Hacked'
  where id = 'f0000000-0000-0000-0000-00000000000a'$$, 'OB cannot rename farm A');

-- ---------------------------------------------------------------------------
-- 2. Farm B's worker cannot read farm A either
-- ---------------------------------------------------------------------------
\echo '--- Farm B worker vs farm A'
:as_WB
select pg_temp.ok((select count(*) from public.inventory_items where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'WB cannot see farm A items');
select pg_temp.ok((select count(*) from public.sales where farm_id = 'f0000000-0000-0000-0000-00000000000a') = 0, 'WB cannot see farm A sales');
select pg_temp.ok((select count(*) from public.stock_levels('f0000000-0000-0000-0000-00000000000a')) = 0, 'WB gets no farm A stock levels');

-- ---------------------------------------------------------------------------
-- 3. Worker A: reads the lists, adds entries, sees only their own entries
-- ---------------------------------------------------------------------------
\echo '--- Worker in farm A'
:as_WA
select pg_temp.ok((select count(*) from public.inventory_items) = 1, 'WA sees farm A items');
select pg_temp.ok((select count(*) from public.products) = 1, 'WA sees farm A products');
select pg_temp.ok((select count(*) from public.stock_movements) = 1, 'WA sees only their own movement, not WA2''s');
select pg_temp.ok((select count(*) from public.sales) = 1, 'WA sees only their own sale');
select pg_temp.ok((select count(*) from public.expenses) = 0, 'WA cannot see the manager''s expense');
select pg_temp.ok((select count(*) from public.audit_log) = 0, 'WA cannot read the audit log');
select pg_temp.ok((select count(*) from public.memberships) = 1, 'WA sees only their own membership');
select pg_temp.ok((select count(*) from public.profiles) = 1, 'WA sees only their own profile');
select pg_temp.ok((select count(*) from public.tasks) = 1, 'WA sees only their task');
select pg_temp.ok((select on_hand from public.stock_levels('f0000000-0000-0000-0000-00000000000a')) = 42,
  'WA sees true stock on hand (60 in - 18 out = 42) from everyone''s movements');
select pg_temp.ok((select is_low from public.stock_levels('f0000000-0000-0000-0000-00000000000a')), 'Layer mash is flagged low (42 <= 50)');
select pg_temp.ok((select count(*) from public.period_totals('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 0,
  'WA cannot see farm money totals');
select pg_temp.ok((select count(*) from public.sales_summary('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 0,
  'WA cannot see the sales summary');
select pg_temp.ok((select count(*) from public.expenses_by_category('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 0,
  'WA cannot see expense categories');

insert into public.stock_movements (farm_id, item_id, kind, quantity, note)
  values ('f0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'out', 7, 'Morning feed');
select pg_temp.ok((select count(*) from public.stock_movements) = 2, 'WA can take stock out');
select pg_temp.ok((select created_by from public.stock_movements where note = 'Morning feed') = '00000000-0000-0000-0000-0000000000a3',
  'The movement is stamped with WA as the author');
insert into public.sales (farm_id, product_id, quantity, unit_price_kobo, customer_name)
  values ('f0000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 2, 480000, 'Walk-in');
select pg_temp.ok((select amount_kobo from public.sales where customer_name = 'Walk-in') = 960000, 'WA can record a sale; total is filled in');
insert into public.expenses (farm_id, category, description, amount_kobo)
  values ('f0000000-0000-0000-0000-00000000000a', 'Transport', 'Okada to market', 150000);
select pg_temp.ok(true, 'WA can record an expense');

select pg_temp.refused($$insert into public.stock_movements (farm_id, item_id, kind, quantity, created_by)
  values ('f0000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'in', 1, '00000000-0000-0000-0000-0000000000a4')$$,
  'WA cannot log a movement under WA2''s name');
select pg_temp.refused($$insert into public.inventory_items (farm_id, name, unit)
  values ('f0000000-0000-0000-0000-00000000000a', 'Diesel', 'litres')$$,
  'WA cannot create inventory items');
select pg_temp.no_rows($$update public.stock_movements set quantity = 1$$, 'WA cannot edit movements');
select pg_temp.refused($$delete from public.stock_movements$$, 'WA cannot delete movements');

update public.tasks set done_at = now(), done_by = '00000000-0000-0000-0000-0000000000a3'
  where id = '40000000-0000-0000-0000-0000000000a3';
select pg_temp.ok((select done_at is not null from public.tasks where id = '40000000-0000-0000-0000-0000000000a3'), 'WA can mark their task done');
select pg_temp.refused($$update public.tasks set title = 'Something else' where id = '40000000-0000-0000-0000-0000000000a3'$$,
  'WA cannot rename a task');
select pg_temp.no_rows($$update public.tasks set done_at = now(), done_by = '00000000-0000-0000-0000-0000000000a3'
  where id = '40000000-0000-0000-0000-0000000000a4'$$, 'WA cannot complete WA2''s task');

-- ---------------------------------------------------------------------------
-- 4. Manager A: sees everything in farm A, ledger stays append-only
-- ---------------------------------------------------------------------------
\echo '--- Manager in farm A'
:as_MA
select pg_temp.ok((select count(*) from public.stock_movements) = 3, 'MA sees every farm A movement');
select pg_temp.ok((select count(*) from public.sales) = 3, 'MA sees every farm A sale');
select pg_temp.ok((select count(*) from public.sales where farm_id = 'f0000000-0000-0000-0000-00000000000b') = 0, 'MA still sees nothing from farm B');
select pg_temp.ok((select revenue_kobo from public.period_totals('f0000000-0000-0000-0000-00000000000a', '2000-01-01', '2100-01-01')) = 8160000,
  'MA gets farm A revenue: (10 + 5 + 2) x 4,800 naira');
select pg_temp.ok((select count(*) from public.overview_alerts('f0000000-0000-0000-0000-00000000000a') where screen = 'inventory') = 1,
  'Low stock shows up in the owner alerts');

update public.inventory_items set reorder_level = 40 where id = '10000000-0000-0000-0000-00000000000a';
select pg_temp.ok((select reorder_level from public.inventory_items where id = '10000000-0000-0000-0000-00000000000a') = 40, 'MA can edit an item');
select pg_temp.refused($$update public.stock_movements set quantity = 1 where id = '30000000-0000-0000-0000-0000000000a3'$$,
  'MA cannot change a movement''s quantity (ledger is append-only)');
update public.stock_movements set deleted_at = now() where id = '30000000-0000-0000-0000-0000000000a4';
select pg_temp.ok((select count(*) from public.audit_log where row_id = '30000000-0000-0000-0000-0000000000a4' and action = 'delete') = 1,
  'MA can void a movement, and it is written to the audit log');
select pg_temp.ok((select on_hand from public.stock_levels('f0000000-0000-0000-0000-00000000000a')) = 53,
  'Voided movement no longer counts (60 - 7 = 53)');
select pg_temp.refused($$insert into public.invites (farm_id, email, role)
  values ('f0000000-0000-0000-0000-00000000000a', 'someone@test.local', 'worker')$$,
  'MA cannot invite staff (owner only)');
select pg_temp.no_rows($$update public.memberships set role = 'owner'
  where user_id = '00000000-0000-0000-0000-0000000000a2'$$, 'MA cannot promote themself');

-- ---------------------------------------------------------------------------
-- 5. Owner A: staff, invites, guards
-- ---------------------------------------------------------------------------
\echo '--- Owner of farm A'
:as_OA
select pg_temp.ok((select count(*) from public.profiles) = 4, 'OA sees their own staff profiles');
select pg_temp.refused($$update public.memberships set role = 'manager'
  where user_id = '00000000-0000-0000-0000-0000000000a1'$$, 'OA cannot demote the last owner');
select pg_temp.refused($$delete from public.sales$$, 'Even the owner cannot hard delete');
insert into public.invites (farm_id, email, role, token)
  values ('f0000000-0000-0000-0000-00000000000a', 'NEW@test.local', 'worker', '50000000-0000-0000-0000-000000000001');
select pg_temp.ok(true, 'OA can invite a worker');
select pg_temp.refused($$insert into public.invites (farm_id, email, role)
  values ('f0000000-0000-0000-0000-00000000000b', 'x@test.local', 'worker')$$,
  'OA cannot invite into farm B');

-- ---------------------------------------------------------------------------
-- 6. Invites
-- ---------------------------------------------------------------------------
\echo '--- Invites'
:as_anon
select pg_temp.ok((select farm_name from public.get_invite('50000000-0000-0000-0000-000000000001')) = 'Test Farm A',
  'The invite page can show the farm name before sign-in');
select pg_temp.refused($$select * from public.farms$$, 'Anonymous visitors cannot read tables');

:as_WB
select pg_temp.refused($$select public.accept_invite('50000000-0000-0000-0000-000000000001')$$,
  'Someone with a different email cannot use the invite');

:as_NEW
select pg_temp.ok((select count(*) from public.farms) = 0, 'NEW sees no farms before accepting');
select pg_temp.ok(public.accept_invite('50000000-0000-0000-0000-000000000001') = 'f0000000-0000-0000-0000-00000000000a',
  'NEW accepts the invite (email match ignores case)');
select pg_temp.ok((select role from public.memberships) = 'worker', 'NEW is now a worker in farm A');
select pg_temp.ok((select count(*) from public.inventory_items) = 1, 'NEW can now see farm A items');
select pg_temp.refused($$select public.accept_invite('50000000-0000-0000-0000-000000000001')$$,
  'The same invite cannot be used twice');

-- ---------------------------------------------------------------------------
-- 7. Creating a farm
-- ---------------------------------------------------------------------------
\echo '--- Creating a farm'
:as_WB
select pg_temp.refused($$select public.create_farm('Second Farm')$$, 'Ordinary users cannot create a farm themselves');
select pg_temp.refused($$insert into public.farms (name) values ('Sneaky')$$, 'Farms cannot be inserted directly');

-- ---------------------------------------------------------------------------
-- 8. Farm requests (public "Book a demo") and platform admins
-- ---------------------------------------------------------------------------
\echo '--- Farm requests'
:as_postgres
insert into public.profiles (id, email, full_name) values
  ('00000000-0000-0000-0000-0000000000d1', 'admin@test.local', 'Platform Admin'),
  ('00000000-0000-0000-0000-0000000000d2', 'Farmer@Test.local', 'New Farmer');
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-0000000000d1');
\set as_ADM 'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000d1"}'';'
\set as_FRM 'reset role; set local role authenticated; set local request.jwt.claims to ''{"sub":"00000000-0000-0000-0000-0000000000d2"}'';'

:as_anon
select public.request_farm('New Farmer', 'Green Acres', 'farmer@test.local', '08030000000', 'Rivers', 'Port Harcourt',
  array['Poultry (layers)', 'Fish'], '6 to 15', '#1E4D2B', '#F2C94C', 'whatsapp', 'Mornings', 'Eggs and feed');
select public.request_farm('New Farmer', 'Green Acres Farm', 'FARMER@test.local', '08030000000', 'Rivers', '',
  array['Fish'], '', '#1E4D2B', '#F2C94C', 'phone', '', '');
select pg_temp.refused($$select * from public.farm_requests$$, 'Visitors can send a request but not read any');
select pg_temp.refused($$insert into public.farm_requests (full_name, farm_name, email, phone, state) values ('x','x','x@x.co','0800000000','x')$$,
  'Requests cannot be inserted directly');

:as_OA
select pg_temp.ok((select count(*) from public.farm_requests) = 0, 'Farm owners cannot see requests');
select pg_temp.refused($$select public.approve_farm_request((select id from public.farm_requests limit 1))$$,
  'Farm owners cannot approve requests');
select pg_temp.refused($$insert into public.invites (farm_id, email, role) values ('f0000000-0000-0000-0000-00000000000a', 'x@test.local', 'owner')$$,
  'Owners cannot invite another owner');
select pg_temp.refused($$select public.create_farm('Mine')$$, 'Owners cannot create more farms themselves');

:as_ADM
select pg_temp.ok((select count(*) from public.farm_requests where email = 'farmer@test.local') = 1, 'The same email twice keeps one request');
select pg_temp.ok((select farm_name from public.farm_requests where email = 'farmer@test.local') = 'Green Acres Farm', 'The second send updates it');
select pg_temp.ok((select count(*) from public.farms) = 0, 'Admins do not see farms they are not in');
select set_config('test.token', public.approve_farm_request((select id from public.farm_requests where email = 'farmer@test.local'),
  '#123D24', '', 'http://127.0.0.1:55321/storage/v1/object/public/logos/requests/11111111-2222-3333-4444-555555555555.png')::text, true);
select pg_temp.ok((select status from public.farm_requests where email = 'farmer@test.local') = 'approved', 'An admin approves the request');
select pg_temp.ok(public.approve_farm_request((select id from public.farm_requests where email = 'farmer@test.local')) = current_setting('test.token')::uuid,
  'Approving again gives the same link');

:as_anon
select pg_temp.ok((select role from public.get_invite(current_setting('test.token')::uuid)) = 'owner',
  'The link is an owner invite for the new farm');

:as_FRM
select public.accept_invite(current_setting('test.token')::uuid);
select pg_temp.ok((select f.name from public.farms f) = 'Green Acres Farm', 'The farmer joins and sees their farm');
select pg_temp.ok((select color_primary from public.farms) = '#123D24', 'The admin''s colour choice wins');
select pg_temp.ok((select color_accent from public.farms) = '#F2C94C', 'An empty choice keeps the requested colour');
select pg_temp.ok((select logo_url from public.farms) like '%/logos/requests/%', 'The farm gets the uploaded logo');
select pg_temp.ok((select role from public.memberships where user_id = '00000000-0000-0000-0000-0000000000d2') = 'owner',
  'They are its owner');
select pg_temp.ok((select count(*) from public.farm_requests) = 0, 'The farmer cannot read the requests table');

-- ---------------------------------------------------------------------------
-- 9. Daily animal records
-- ---------------------------------------------------------------------------
\echo '--- Animal records'
:as_postgres
insert into public.livestock_groups (id, farm_id, name, kind, head_count) values
  ('40000000-0000-0000-0000-00000000000a', 'f0000000-0000-0000-0000-00000000000a', 'Layer house 1', 'Layers', 100),
  ('40000000-0000-0000-0000-00000000000b', 'f0000000-0000-0000-0000-00000000000b', 'Pond 1', 'Catfish', 500);

:as_WA
select public.record_livestock_day('41000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a',
  80, 2, 3, '10000000-0000-0000-0000-00000000000a', 4, null, 'Morning round');
-- The same record sent again (a retry) changes nothing.
select public.record_livestock_day('41000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a',
  80, 2, 3, '10000000-0000-0000-0000-00000000000a', 4, null, 'Morning round');
select pg_temp.ok((select count(*) from public.livestock_records) = 1, 'A worker records eggs, deaths and feed (retry saves once)');
select pg_temp.ok((select head_count from public.livestock_groups where id = '40000000-0000-0000-0000-00000000000a') = 97,
  'Deaths lower the head count (100 - 3)');
select pg_temp.ok(exists (select 1 from public.stock_movements where kind = 'out' and quantity = 4
                          and note = 'Fed to Layer house 1' and created_by = app.current_user_id()),
  'Feed given is taken out of stock');
select pg_temp.refused($$select public.record_livestock_day('41000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-00000000000b', 5, null, 0, null, null, null, null)$$,
  'A worker cannot record for another farm''s group');
select pg_temp.refused($$select public.record_livestock_day('41000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-00000000000a', null, null, 500, null, null, null, null)$$,
  'Deaths cannot exceed the head count');
select pg_temp.refused($$insert into public.livestock_records (id, farm_id, group_id, recorded_on) values (gen_random_uuid(), 'f0000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', current_date)$$,
  'Records cannot be inserted directly');
select pg_temp.refused($$select public.void_livestock_record('41000000-0000-0000-0000-000000000001')$$, 'Workers cannot undo records');
select pg_temp.ok((select count(*) from public.livestock_daily('f0000000-0000-0000-0000-00000000000a', current_date - 1, current_date)) = 0,
  'Workers get no farm totals');

:as_WA2
select pg_temp.ok((select count(*) from public.livestock_records) = 0, 'Another worker does not see that record');

:as_OB
select pg_temp.ok((select count(*) from public.livestock_records) = 0, 'Farm B cannot see farm A records');

:as_MA
select pg_temp.ok((select sum(eggs) from public.livestock_daily('f0000000-0000-0000-0000-00000000000a', current_date - 1, current_date + 1)) = 80,
  'The manager sees eggs per day');
select public.void_livestock_record('41000000-0000-0000-0000-000000000001');
select pg_temp.ok((select head_count from public.livestock_groups where id = '40000000-0000-0000-0000-00000000000a') = 100,
  'Undoing a record puts the deaths back');
select pg_temp.ok((select deleted_at is not null from public.stock_movements where id = (select stock_movement_id from public.livestock_records where id = '41000000-0000-0000-0000-000000000001')),
  'Undoing a record voids the feed taken out');

\echo '--- Feed stage and backdating'
:as_MA
select public.record_livestock_day('41000000-0000-0000-0000-0000000000f1', '40000000-0000-0000-0000-00000000000a',
  null, null, 0, null, null, null, null, 'Grower', current_date - 20);
select pg_temp.ok((select recorded_on from public.livestock_records where id = '41000000-0000-0000-0000-0000000000f1') = current_date - 20,
  'A manager can backdate a record by weeks');
select pg_temp.ok((select feed_stage from public.livestock_groups where id = '40000000-0000-0000-0000-00000000000a') = 'Grower',
  'Recording a feed stage sets the group''s current feed');
select public.record_livestock_day('41000000-0000-0000-0000-0000000000f2', '40000000-0000-0000-0000-00000000000a',
  null, null, 0, null, null, null, null, 'Starter', current_date - 40);
select pg_temp.ok((select feed_stage from public.livestock_groups where id = '40000000-0000-0000-0000-00000000000a') = 'Grower',
  'An older record does not change the current feed');
:as_WA
select public.record_livestock_day('41000000-0000-0000-0000-0000000000f3', '40000000-0000-0000-0000-00000000000a',
  5, null, 0, null, null, null, null, null, current_date - 3);
select pg_temp.ok((select recorded_on from public.livestock_records where id = '41000000-0000-0000-0000-0000000000f3') = current_date - 3,
  'A worker can backdate a few days');
select pg_temp.refused($$select public.record_livestock_day(gen_random_uuid(), '40000000-0000-0000-0000-00000000000a', 5, null, 0, null, null, null, null, null, current_date - 10)$$,
  'A worker cannot go back more than 7 days');
select pg_temp.refused($$select public.record_livestock_day(gen_random_uuid(), '40000000-0000-0000-0000-00000000000a', 5, null, 0, null, null, null, null, null, current_date + 1)$$,
  'Nobody can record for a future day');

-- ---------------------------------------------------------------------------
-- 10. Vaccination programs
-- ---------------------------------------------------------------------------
\echo '--- Vaccination programs'
:as_WA
select pg_temp.refused($$insert into public.health_programs (farm_id, name) values ('f0000000-0000-0000-0000-00000000000a', 'Mine')$$,
  'Workers cannot create programs');

:as_MA
insert into public.health_programs (id, farm_id, name) values ('50000000-0000-0000-0000-0000000000a1', 'f0000000-0000-0000-0000-00000000000a', 'Layers');
insert into public.health_program_steps (id, farm_id, program_id, day_from, day_to, title, route, item_id) values
  ('51000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-0000000000a1', 9, null, '1st Gumboro', 'Oral', '10000000-0000-0000-0000-00000000000a'),
  ('51000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-0000000000a1', 21, 23, '1st Lasota', 'Oral', null),
  ('51000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-00000000000a', '50000000-0000-0000-0000-0000000000a1', 60, null, 'Deworming', 'Oral', null);
-- The batch arrived 22 days ago.
update public.livestock_groups set program_id = '50000000-0000-0000-0000-0000000000a1', started_on = current_date - 22
where id = '40000000-0000-0000-0000-00000000000a';
select pg_temp.refused($$insert into public.health_program_steps (farm_id, program_id, day_from, title) values ('f0000000-0000-0000-0000-00000000000b', '50000000-0000-0000-0000-0000000000a1', 1, 'x')$$,
  'A step cannot point at another farm''s program');

:as_WA
select pg_temp.ok((select status from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = '1st Gumboro') = 'overdue',
  'Day 9 dose, 22 days in, is overdue');
select pg_temp.ok((select status from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = '1st Lasota') = 'due',
  'Day 21-23 dose is due today (day 22)');
select pg_temp.ok((select status from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = 'Deworming') = 'later',
  'Day 60 dose is later');
select public.give_dose('52000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a', '51000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-00000000000a', 2, 'Late, sorry');
select public.give_dose('52000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a', '51000000-0000-0000-0000-000000000001',
  '10000000-0000-0000-0000-00000000000a', 2, 'Late, sorry');
select pg_temp.ok((select status from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = '1st Gumboro') = 'done',
  'A worker marks it given (a retry saves once)');
select pg_temp.ok((select given_by from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = '1st Gumboro') is null,
  'Workers do not see other people''s names in the schedule');
select pg_temp.ok(exists (select 1 from public.stock_movements where note = '1st Gumboro for Layer house 1' and quantity = 2),
  'The vaccine used comes out of stock');
select pg_temp.refused($$select public.give_dose(gen_random_uuid(), '40000000-0000-0000-0000-00000000000a', '51000000-0000-0000-0000-000000000001', null, null, null)$$,
  'The same step cannot be given twice');
select pg_temp.refused($$select public.void_dose('52000000-0000-0000-0000-000000000001')$$, 'Workers cannot undo a dose');

:as_OB
select pg_temp.ok((select count(*) from public.health_schedule('f0000000-0000-0000-0000-00000000000a')) = 0, 'Farm B cannot see farm A''s schedule');
select pg_temp.ok((select count(*) from public.health_programs) = 0, 'Farm B cannot see farm A''s programs');
select pg_temp.refused($$select public.give_dose(gen_random_uuid(), '40000000-0000-0000-0000-00000000000a', '51000000-0000-0000-0000-000000000002', null, null, null)$$,
  'Farm B cannot record a dose for farm A');

:as_MA
select pg_temp.ok((select given_by from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = '1st Gumboro') = 'Worker A',
  'The manager sees who gave it');
select public.void_dose('52000000-0000-0000-0000-000000000001');
select pg_temp.ok((select status from public.health_schedule('f0000000-0000-0000-0000-00000000000a') where title = '1st Gumboro') = 'overdue',
  'Undo makes it overdue again');
select pg_temp.ok((select deleted_at is not null from public.stock_movements where note = '1st Gumboro for Layer house 1'),
  'Undo puts the vaccine back in stock');

-- ---------------------------------------------------------------------------
-- 11. Photos on records
-- ---------------------------------------------------------------------------
\echo '--- Photos'
:as_WA
insert into public.attachments (farm_id, record_type, record_id, path) values
  ('f0000000-0000-0000-0000-00000000000a', 'expense', gen_random_uuid(), 'farms/f0000000-0000-0000-0000-00000000000a/60000000-0000-0000-0000-000000000001.jpg');
select pg_temp.ok((select count(*) from public.attachments) = 1, 'A worker links a photo to their record');
select pg_temp.refused($$insert into public.attachments (farm_id, record_type, record_id, path) values
  ('f0000000-0000-0000-0000-00000000000a', 'expense', gen_random_uuid(), 'farms/f0000000-0000-0000-0000-00000000000b/60000000-0000-0000-0000-000000000002.jpg')$$,
  'A photo must sit in its own farm''s folder');
select pg_temp.refused($$insert into public.attachments (farm_id, record_type, record_id, path) values
  ('f0000000-0000-0000-0000-00000000000b', 'expense', gen_random_uuid(), 'farms/f0000000-0000-0000-0000-00000000000b/60000000-0000-0000-0000-000000000003.jpg')$$,
  'A worker cannot add photos to another farm');

:as_WA2
select pg_temp.ok((select count(*) from public.attachments) = 0, 'Another worker does not see that photo');
:as_OB
select pg_temp.ok((select count(*) from public.attachments) = 0, 'Farm B does not see farm A photos');
:as_MA
select pg_temp.ok((select count(*) from public.attachments) = 1, 'The manager sees the photo');

-- ---------------------------------------------------------------------------
-- 12. Staff activity (owners and managers only)
-- ---------------------------------------------------------------------------
\echo '--- Staff activity'
:as_WA
select pg_temp.ok((select count(*) from public.staff_activity('f0000000-0000-0000-0000-00000000000a', current_date - 30, current_date)) = 0,
  'Workers cannot see the staff activity summary');
select pg_temp.ok((select count(*) from public.staff_timeline('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a4', current_date - 30, current_date)) = 0,
  'Workers cannot see another person''s timeline');
:as_OB
select pg_temp.ok((select count(*) from public.staff_activity('f0000000-0000-0000-0000-00000000000a', current_date - 30, current_date)) = 0,
  'Farm B cannot see farm A''s staff activity');
:as_MA
select pg_temp.ok((select count(*) from public.staff_activity('f0000000-0000-0000-0000-00000000000a', current_date - 30, current_date)) >= 4,
  'The manager sees everyone in the farm');
select pg_temp.ok((select count(*) from public.staff_timeline('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a3', current_date - 30, current_date)) > 0,
  'The manager sees a worker''s timeline');

-- ---------------------------------------------------------------------------
-- 13. Salaries and reminders
-- ---------------------------------------------------------------------------
\echo '--- Salaries'
:as_WA
select pg_temp.refused($$insert into public.payroll_people (farm_id, name, monthly_kobo) values ('f0000000-0000-0000-0000-00000000000a', 'Me', 100)$$,
  'Workers cannot add salaries');

:as_MA
insert into public.payroll_people (id, farm_id, name, monthly_kobo, pay_day, started_on) values
  ('70000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-00000000000a', 'Musa', 6000000, 1, current_date - 90),
  ('70000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-00000000000a', 'Ada',  8000000, 31, current_date - 90);
select pg_temp.ok((select status from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Musa')
                  in ('overdue', 'due'), 'Pay day 1 this month is due or overdue');
select public.pay_salary('71000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', current_date, 6000000, null, 'cash', null);
select public.pay_salary('71000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000001', current_date, 6000000, null, 'cash', null);
select pg_temp.ok((select status from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Musa') = 'paid',
  'Ticking Paid marks the month paid (a retry pays once)');
select pg_temp.ok((select count(*) from public.expenses where category = 'Salaries' and amount_kobo = 6000000 and deleted_at is null) = 1,
  'Paying also records a Salaries expense');
-- Paid in parts, and overpaid: the extra rolls into next month.
select public.pay_salary('71000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000001', current_date, 1000000, null, 'cash', 'Extra, advance');
select pg_temp.ok((select over_kobo from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Musa') = 1000000,
  'Paying more than the salary shows as overpaid');
select pg_temp.ok((select credit_kobo from public.payroll_month('f0000000-0000-0000-0000-00000000000a', (date_trunc('month', current_date) + interval '1 month')::date) where name = 'Musa') = 1000000
  and (select balance_kobo from public.payroll_month('f0000000-0000-0000-0000-00000000000a', (date_trunc('month', current_date) + interval '1 month')::date) where name = 'Musa') = 5000000,
  'The overpaid money takes that much off next month');
select public.pay_salary('71000000-0000-0000-0000-000000000003', '70000000-0000-0000-0000-000000000002', current_date, 3000000, null, 'cash', 'Part');
select pg_temp.ok((select balance_kobo from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Ada') = 5000000
  and (select status from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Ada') <> 'paid',
  'A part payment leaves the balance owing');
select public.pay_salary('71000000-0000-0000-0000-000000000004', '70000000-0000-0000-0000-000000000002', current_date, 5000000, null, 'cash', 'Rest');
select pg_temp.ok((select status from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Ada') = 'paid'
  and (select paid_kobo from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Ada') = 8000000,
  'Paying the rest in a second part marks the month paid');
select public.void_salary_payment('71000000-0000-0000-0000-000000000004');
select public.void_salary_payment('71000000-0000-0000-0000-000000000003');

select public.void_salary_payment('71000000-0000-0000-0000-000000000001');
select pg_temp.ok((select status from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Musa') <> 'paid',
  'Undo makes it unpaid again');
select pg_temp.ok((select count(*) from public.expenses where category = 'Salaries' and amount_kobo = 6000000 and deleted_at is null) = 0,
  'Undo removes the salary expense too');

:as_WA
select pg_temp.ok((select count(*) from public.payroll_people) = 0, 'Workers cannot see salaries');
select pg_temp.ok((select count(*) from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date)) = 0, 'Workers get no payroll');
select pg_temp.refused($$select public.pay_salary(gen_random_uuid(), '70000000-0000-0000-0000-000000000002', current_date, 1, null, 'cash', null)$$,
  'Workers cannot mark salaries paid');
:as_OB
select pg_temp.ok((select count(*) from public.payroll_people) = 0, 'Farm B cannot see farm A salaries');

\echo '--- Medicine and vaccines kept apart'
:as_MA
select pg_temp.ok((select count(*) from public.health_program_steps where kind = 'vaccine') >= 0, 'Steps carry a kind');
select public.give_medicine('75000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a',
  'Oxytetracycline', 'Coughing', '10000000-0000-0000-0000-00000000000a', 2, current_date - 2, null);
select public.give_medicine('75000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-00000000000a',
  'Oxytetracycline', 'Coughing', '10000000-0000-0000-0000-00000000000a', 2, current_date - 2, null);
select pg_temp.ok((select count(*) from public.health_doses where id = '75000000-0000-0000-0000-000000000001' and kind = 'medicine' and step_id is null and given_on = current_date - 2) = 1,
  'A one-off medicine is recorded, backdated (a retry saves once)');
select pg_temp.ok(exists (select 1 from public.stock_movements where kind = 'out' and quantity = 2 and note like 'Oxytetracycline for %'),
  'Medicine from stock is taken out of stock');
select pg_temp.refused($$select public.give_medicine(gen_random_uuid(), '40000000-0000-0000-0000-00000000000a', '  ', null, null, null, null, null)$$,
  'A medicine needs a name');
select public.void_dose('75000000-0000-0000-0000-000000000001');
select pg_temp.ok((select deleted_at is not null from public.health_doses where id = '75000000-0000-0000-0000-000000000001'), 'A treatment can be undone');
:as_WB
select pg_temp.refused($$select public.give_medicine(gen_random_uuid(), '40000000-0000-0000-0000-00000000000a', 'Mine', null, null, null, null, null)$$,
  'Another farm cannot record medicine for this group');

\echo '--- Entry dates'
:as_WA
insert into public.expenses (farm_id, category, description, amount_kobo, spent_on) values
  ('f0000000-0000-0000-0000-00000000000a', 'Feed', 'Backdated 3 days', 100, current_date - 3);
select pg_temp.ok((select count(*) from public.expenses where description = 'Backdated 3 days') = 1, 'A worker can enter an expense from 3 days ago');
select pg_temp.refused($$insert into public.expenses (farm_id, category, description, amount_kobo, spent_on) values ('f0000000-0000-0000-0000-00000000000a', 'Feed', 'Too old', 100, current_date - 10)$$,
  'A worker cannot go back more than 7 days');
select pg_temp.refused($$insert into public.expenses (farm_id, category, description, amount_kobo, spent_on) values ('f0000000-0000-0000-0000-00000000000a', 'Feed', 'Tomorrow', 100, current_date + 2)$$,
  'Nobody can enter an expense for the future');
select pg_temp.refused($$insert into public.sales (farm_id, product_id, quantity, unit_price_kobo, amount_kobo, sold_on) values ('f0000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 1, 100, 100, current_date - 20)$$,
  'The same limit applies to sales');
:as_MA
insert into public.expenses (farm_id, category, description, amount_kobo, spent_on) values
  ('f0000000-0000-0000-0000-00000000000a', 'Feed', 'Backdated 60 days', 100, current_date - 60);
select pg_temp.ok((select count(*) from public.expenses where description = 'Backdated 60 days') = 1, 'A manager can enter an expense from months ago');

\echo '--- Pay as you go'
:as_MA
insert into public.payroll_people (id, farm_id, name, pay_type, monthly_kobo, usual_kobo, started_on) values
  ('70000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-00000000000a', 'Casual Sam', 'as_you_go', 0, 500000, current_date - 10);
select pg_temp.ok((select count(*) from public.payroll_month('f0000000-0000-0000-0000-00000000000a', current_date) where name = 'Casual Sam') = 0,
  'Pay-as-you-go people are not on the monthly payroll');
select public.pay_labour('72000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000003', 500000, current_date - 3, 'cash', '2 days weeding', null);
select public.pay_labour('72000000-0000-0000-0000-000000000001', '70000000-0000-0000-0000-000000000003', 500000, current_date - 3, 'cash', '2 days weeding', null);
select public.pay_labour('72000000-0000-0000-0000-000000000002', '70000000-0000-0000-0000-000000000003', 300000, current_date, 'transfer', null, null);
select pg_temp.ok((select count(*) from public.labour_payments where person_id = '70000000-0000-0000-0000-000000000003' and deleted_at is null) = 2,
  'A person can be paid many times (a retry pays once)');
select pg_temp.ok((select count(*) from public.expenses where category = 'Labour' and deleted_at is null and amount_kobo in (500000, 300000)) = 2,
  'Each payment also records a Labour expense');
select pg_temp.ok((select spent_on from public.expenses where category = 'Labour' and amount_kobo = 500000 and deleted_at is null) = current_date - 3,
  'A payment can be backdated');
select pg_temp.refused($$select public.pay_labour(gen_random_uuid(), '70000000-0000-0000-0000-000000000003', 100, current_date + 2, 'cash', null, null)$$,
  'A payment cannot be dated in the future');
select public.void_labour_payment('72000000-0000-0000-0000-000000000002');
select pg_temp.ok((select count(*) from public.expenses where category = 'Labour' and amount_kobo = 300000 and deleted_at is null) = 0,
  'Undo removes the labour expense too');
:as_WA
select pg_temp.ok((select count(*) from public.labour_payments) = 0, 'Workers cannot see labour payments');
select pg_temp.refused($$select public.pay_labour(gen_random_uuid(), '70000000-0000-0000-0000-000000000003', 100, null, 'cash', null, null)$$,
  'Workers cannot pay labour');
:as_OB
select pg_temp.ok((select count(*) from public.labour_payments) = 0, 'Farm B cannot see farm A labour payments');

\echo '--- Rent and lease'
:as_WA
select pg_temp.refused($$insert into public.leases (farm_id, name, amount_kobo, starts_on) values ('f0000000-0000-0000-0000-00000000000a', 'Mine', 100, current_date)$$,
  'Workers cannot add a lease');
:as_MA
insert into public.leases (id, farm_id, name, landlord, amount_kobo, frequency, starts_on) values
  ('73000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-00000000000a', 'Farm land', 'Chief Okoro', 120000000, 'monthly', current_date - 10);
select pg_temp.ok((select status from public.lease_status('f0000000-0000-0000-0000-00000000000a') where name = 'Farm land') = 'overdue',
  'Rent that started 10 days ago and is unpaid is overdue');
select pg_temp.refused($$select public.pay_lease(gen_random_uuid(), '73000000-0000-0000-0000-000000000001', current_date - 9, 1, null, 'cash', null)$$,
  'Only the lease''s own rent dates can be paid');
select public.pay_lease('74000000-0000-0000-0000-000000000001', '73000000-0000-0000-0000-000000000001', current_date - 10, 120000000, current_date - 8, 'transfer', null);
select public.pay_lease('74000000-0000-0000-0000-000000000001', '73000000-0000-0000-0000-000000000001', current_date - 10, 120000000, current_date - 8, 'transfer', null);
select pg_temp.ok((select count(*) from public.lease_payments where lease_id = '73000000-0000-0000-0000-000000000001' and deleted_at is null) = 1,
  'Paying rent works (a retry pays once)');
select pg_temp.ok((select status from public.lease_status('f0000000-0000-0000-0000-00000000000a') where name = 'Farm land') = 'upcoming',
  'After paying, the next month is not due yet');
select pg_temp.ok((select spent_on from public.expenses where category = 'Rent' and amount_kobo = 120000000 and deleted_at is null) = current_date - 8,
  'Paying rent records a Rent expense on the day it was paid (backdating works)');
select pg_temp.refused($$select public.pay_lease(gen_random_uuid(), '73000000-0000-0000-0000-000000000001', current_date - 10, 1, null, 'cash', null)$$,
  'The same rent period cannot be paid twice');
select public.void_lease_payment('74000000-0000-0000-0000-000000000001');
select pg_temp.ok((select status from public.lease_status('f0000000-0000-0000-0000-00000000000a') where name = 'Farm land') = 'overdue'
  and (select count(*) from public.expenses where category = 'Rent' and deleted_at is null) = 0,
  'Undo makes it overdue again and removes the Rent expense');
:as_WA
select pg_temp.ok((select count(*) from public.leases) = 0, 'Workers cannot see leases');
select pg_temp.ok((select count(*) from public.lease_status('f0000000-0000-0000-0000-00000000000a')) = 0, 'Workers get no lease list');
:as_OB
select pg_temp.ok((select count(*) from public.leases) = 0, 'Farm B cannot see farm A leases');

\echo '--- Reminders'
:as_anon
select pg_temp.ok((select count(*) from public.due_reminders('wrong-key-wrong-key-wrong-key')) = 0, 'A wrong key gets nothing');
select pg_temp.ok((select count(*) from public.due_reminders(null)) = 0, 'No key gets nothing');
select pg_temp.refused($$select * from app.cron_keys$$, 'The stored key hash cannot be read');
:as_postgres
insert into app.cron_keys (key_hash) values (encode(sha256(convert_to('test-cron-secret-0123456789abcdef', 'UTF8')), 'hex'));
:as_anon
select pg_temp.ok((select owner_emails from public.due_reminders('test-cron-secret-0123456789abcdef') where farm_name = 'Test Farm A') = array['oa@test.local'],
  'The right key gets farm A''s reminders, addressed to its owner');
select pg_temp.ok((select jsonb_array_length(salaries) from public.due_reminders('test-cron-secret-0123456789abcdef') where farm_name = 'Test Farm A') >= 1,
  'The unpaid salary is in the reminder');

\echo ''
\echo 'All RLS checks passed.'
rollback;
