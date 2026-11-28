-- DEV ONLY. Demo farm built from the mockup's sample data.
--
-- Loaded automatically into the LOCAL database by `npm run db:start` and
-- `npm run db:reset`. Never run this against a shared or production project:
-- real farms start empty and enter their own data.
--
-- Demo logins (all use the password: farm-demo-1)
--   owner@demo.local     owner
--   emeka@demo.local     manager  (Farm supervisor)
--   grace@demo.local     worker   (Poultry attendant)
--   tunde@demo.local     worker   (Irrigation and ponds)
--   blessing@ / ibrahim@ / chioma@demo.local   workers
--   newfarmer@demo.local has a login but no farm yet
--   manager@demo.local   manager  (for demos)
--   staff@demo.local     worker   (for demos; has tasks today)
--   admin@demo.local     platform admin (reviews farm requests at /admin)

do $seed$
begin


-- ---------------------------------------------------------------------------
-- Login users. Inserting into auth.* is Supabase-specific, which is fine for
-- a local-only seed. The adapter trigger copies each one into profiles.
-- ---------------------------------------------------------------------------
create temporary table seed_people (key text primary key, id uuid, email text, full_name text, role public.farm_role, job_title text)
;

insert into seed_people values
  ('owner',     '0d000000-0000-4000-8000-000000000001', 'owner@demo.local',     'Demo Owner', 'owner',   'Owner'),
  ('emeka',     '0d000000-0000-4000-8000-000000000002', 'emeka@demo.local',     'Emeka',      'manager', 'Farm supervisor'),
  ('blessing',  '0d000000-0000-4000-8000-000000000003', 'blessing@demo.local',  'Blessing',   'worker',  'Harvest lead'),
  ('tunde',     '0d000000-0000-4000-8000-000000000004', 'tunde@demo.local',     'Tunde',      'worker',  'Irrigation and ponds'),
  ('grace',     '0d000000-0000-4000-8000-000000000005', 'grace@demo.local',     'Grace',      'worker',  'Poultry attendant'),
  ('ibrahim',   '0d000000-0000-4000-8000-000000000006', 'ibrahim@demo.local',   'Ibrahim',    'worker',  'Drivers and sales'),
  ('chioma',    '0d000000-0000-4000-8000-000000000007', 'chioma@demo.local',    'Chioma',     'worker',  'Animal health'),
  ('newfarmer', '0d000000-0000-4000-8000-000000000008', 'newfarmer@demo.local', 'New Farmer', null,      null),
  -- Easy-to-remember logins for demos (see docs/demo-guide.md).
  ('manager',   '0d000000-0000-4000-8000-000000000009', 'manager@demo.local',   'Amaka (demo manager)', 'manager', 'Farm manager'),
  ('staff',     '0d000000-0000-4000-8000-00000000000a', 'staff@demo.local',     'Musa (demo staff)',    'worker',  'Farm hand'),
  -- Platform admin: reviews "Book a demo" requests at /admin. Not in any farm.
  ('admin',     '0d000000-0000-4000-8000-00000000000b', 'admin@demo.local',     'Platform Admin',       null,      null);

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', p.id, 'authenticated', 'authenticated', p.email,
  extensions.crypt('farm-demo-1', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', jsonb_build_object('full_name', p.full_name),
  now(), now(), '', '', '', '', '', '', '', ''
from seed_people p;

insert into auth.identities (id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), p.id, p.id::text, 'email',
       jsonb_build_object('sub', p.id::text, 'email', p.email, 'email_verified', true),
       now(), now(), now()
from seed_people p;

-- ---------------------------------------------------------------------------
-- The farm and its people
-- ---------------------------------------------------------------------------
insert into public.farms (id, name, created_by)
values ('fd000000-0000-4000-8000-000000000001', 'Demo Farm', '0d000000-0000-4000-8000-000000000001');

insert into public.memberships (farm_id, user_id, role, job_title, created_by)
select 'fd000000-0000-4000-8000-000000000001', p.id, p.role, p.job_title, '0d000000-0000-4000-8000-000000000001'
from seed_people p where p.role is not null;

-- ---------------------------------------------------------------------------
-- Fields (mockup FIELDS)
-- ---------------------------------------------------------------------------
-- Planting and harvest dates come from the mockup's "days to harvest" and progress %.
insert into public.fields (farm_id, name, crop, area_ha, stage, issue, planted_on, harvest_on, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.name, v.crop, v.ha, v.stage::public.field_stage, v.issue,
       case when v.stage = 'fallow' then null
            when v.prog >= 100 then current_date - 120
            else current_date - round(v.days * v.prog / (100.0 - v.prog))::int end,
       case when v.stage = 'fallow' then null else current_date + v.days end,
       '0d000000-0000-4000-8000-000000000001'
from (values
  ('A1', 'Maize',      4.2, 'growing',   null, 62, 34),
  ('A2', 'Cassava',    6.0, 'growing',   null, 38, 152),
  ('A3', 'Yam',        3.1, 'growing',   null, 71, 58),
  ('B1', 'Tomato',     1.4, 'attention', 'Soil moisture is below target and leaf spots were reported.', 58, 21),
  ('B2', 'Pepper',     1.1, 'growing',   null, 55, 27),
  ('B3', 'Plantain',   5.0, 'ready',     null, 100, 0),
  ('C1', 'Maize',      3.8, 'ready',     null, 100, 0),
  ('C2', 'Cover crop', 2.5, 'fallow',    null, 0, 0),
  ('C3', 'Okra',       0.9, 'growing',   null, 80, 12),
  ('D1', 'Cassava',    5.4, 'growing',   null, 24, 190),
  ('D2', 'Cucumber',   0.8, 'attention', 'Drip line fault. The north rows are not getting water.', 46, 25),
  ('D3', null,         2.0, 'fallow',    null, 0, 0)
) v (name, crop, ha, stage, issue, prog, days);

-- ---------------------------------------------------------------------------
-- Livestock (mockup LIVE)
-- ---------------------------------------------------------------------------
insert into public.livestock_groups (farm_id, name, kind, head_count, status, notes, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.name, v.kind, v.n, v.status::public.livestock_status, v.notes,
       '0d000000-0000-4000-8000-000000000001'
from (values
  ('Layer house 1',   'Layers',   1800, 'healthy',   'Lay rate 82%'),
  ('Broiler batch 7', 'Broilers', 1200, 'watch',     'Day 28 of 42. Mortality 1.6%.'),
  ('Goat pen G1',     'Goats',      64, 'healthy',   '6 kids due'),
  ('Fish pond 1',     'Catfish',  3200, 'healthy',   'Avg 620 g'),
  ('Fish pond 2',     'Catfish',  2800, 'attention', 'Avg 410 g. Mortality 2.1%. Check oxygen.')
) v (name, kind, n, status, notes);

-- ---------------------------------------------------------------------------
-- Inventory (mockup INV). Stock on hand is built from the ledger: one
-- delivery 15 days ago, then daily use, ending at the mockup's level.
-- ---------------------------------------------------------------------------
create temporary table seed_inv (name text, unit text, on_hand numeric, reorder numeric, per_day numeric, who text)
;
insert into seed_inv values
  ('Layer mash',       '25 kg bags', 42,   50,   7.9, 'grace'),
  ('Broiler feed',     '25 kg bags', 96,   40,   5.4, 'grace'),
  ('Fish feed',        '15 kg bags', 38,   20,   5.5, 'tunde'),
  ('NPK 15-15-15',     '50 kg bags', 22,   15,   0.6, 'blessing'),
  ('Maize seed',       'kg',         120,  40,   2,   'blessing'),
  ('Herbicide',        'litres',     14,   10,   0.4, 'blessing'),
  ('Diesel',           'litres',     85,   100,  12,  'tunde'),
  ('Poultry vaccines', 'doses',      2400, 1500, 40,  'chioma'),
  ('Egg trays',        'pieces',     80,   100,  12,  'grace');

insert into public.inventory_items (farm_id, name, unit, reorder_level, created_by)
select 'fd000000-0000-4000-8000-000000000001', name, unit, reorder, '0d000000-0000-4000-8000-000000000002'
from seed_inv;

-- Delivery: enough to cover 14 days of use and finish at on_hand.
insert into public.stock_movements (farm_id, item_id, kind, quantity, note, occurred_at, created_at, created_by)
select i.farm_id, i.id, 'in', s.on_hand + s.per_day * 14, 'Delivery from supplier',
       now() - interval '15 days', now() - interval '15 days', '0d000000-0000-4000-8000-000000000002'
from seed_inv s
join public.inventory_items i on i.farm_id = 'fd000000-0000-4000-8000-000000000001' and i.name = s.name;

-- Daily use for the last 14 days.
insert into public.stock_movements (farm_id, item_id, kind, quantity, note, occurred_at, created_at, created_by)
select i.farm_id, i.id, 'out', s.per_day, 'Daily use',
       date_trunc('day', now()) - make_interval(days => d + 1) + interval '8 hours',
       date_trunc('day', now()) - make_interval(days => d + 1) + interval '8 hours',
       (select id from seed_people where key = s.who)
from seed_inv s
join public.inventory_items i on i.farm_id = 'fd000000-0000-4000-8000-000000000001' and i.name = s.name
cross join generate_series(0, 13) d;

-- ---------------------------------------------------------------------------
-- Products (mockup PRODUCTS, prices in kobo)
-- ---------------------------------------------------------------------------
insert into public.products (farm_id, name, unit, unit_price_kobo, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.name, v.unit, v.naira * 100, '0d000000-0000-4000-8000-000000000001'
from (values
  ('Eggs',     'crate of 30', 4800),
  ('Maize',    '100 kg bag',  62000),
  ('Tomatoes', 'basket',      28000),
  ('Cassava',  'tonne',       180000),
  ('Plantain', 'bunch',       3500),
  ('Catfish',  'kg',          3800),
  ('Broilers', 'bird',        9500),
  ('Yam',      'tuber',       1800)
) v (name, unit, naira);

-- ---------------------------------------------------------------------------
-- Sales: the mockup's ten recent orders ...
-- ---------------------------------------------------------------------------
insert into public.sales (farm_id, product_id, customer_name, quantity, unit_price_kobo, status, sold_on, due_on, created_by)
select p.farm_id, p.id, v.cust, v.qty, p.unit_price_kobo, v.status::public.sale_status,
       current_date - v.days_ago, current_date - v.days_ago + v.terms,
       (select id from seed_people where key = 'ibrahim')
from (values
  ('FreshLine Supermarket',  'Eggs',     120, 'paid',      0,  0),
  ('Sunrise Hotel Catering', 'Catfish',  85,  'pending',   1,  7),
  ('Okoro & Sons Traders',   'Maize',    40,  'delivered', 2,  0),
  ('Ada''s Kitchen',         'Tomatoes', 14,  'pending',   3,  7),
  ('Bright Mart',            'Plantain', 150, 'paid',      4,  0),
  ('Pelican Foods Ltd',      'Cassava',  6,   'pending',   11, 7),   -- overdue
  ('Mama Ngozi Foods',       'Broilers', 60,  'delivered', 6,  0),
  ('Greenfield Schools',     'Eggs',     80,  'delivered', 8,  0),
  ('Okoro & Sons Traders',   'Yam',      400, 'pending',   14, 7),   -- overdue
  ('FreshLine Supermarket',  'Eggs',     100, 'delivered', 9,  0)
) v (cust, product, qty, status, days_ago, terms)
join public.products p on p.farm_id = 'fd000000-0000-4000-8000-000000000001' and p.name = v.product;

-- ... plus a year of older history so the charts have something to show.
-- Fixed random seed, so every reset produces the same numbers.
-- (The whole file runs as one DO block because the CLI sends it as a batch.)
perform setseed(0.42);
with typical (name, max_qty) as (values
  ('Eggs', 60), ('Maize', 10), ('Tomatoes', 8), ('Cassava', 2),
  ('Plantain', 60), ('Catfish', 40), ('Broilers', 25), ('Yam', 150)
), customers (i, name) as (values
  (0, 'FreshLine Supermarket'), (1, 'Sunrise Hotel Catering'), (2, 'Okoro & Sons Traders'),
  (3, 'Ada''s Kitchen'), (4, 'Bright Mart'), (5, 'Pelican Foods Ltd'),
  (6, 'Mama Ngozi Foods'), (7, 'Greenfield Schools'), (8, null)
), draws as (
  select d, p.id as product_id, p.unit_price_kobo, t.max_qty,
         random() as r_sell, random() as r_qty, random() as r_cust, random() as r_status
  from generate_series(15, 365) d
  cross join public.products p
  join typical t on t.name = p.name
  where p.farm_id = 'fd000000-0000-4000-8000-000000000001'
)
insert into public.sales (farm_id, product_id, customer_name, quantity, unit_price_kobo, status, sold_on, created_by)
select 'fd000000-0000-4000-8000-000000000001', product_id,
       (select name from customers where i = floor(r_cust * 9)::int),
       greatest(1, round(r_qty * max_qty)), unit_price_kobo,
       case when r_status < 0.5 then 'paid' else 'delivered' end::public.sale_status,
       current_date - d, (select id from seed_people where key = 'ibrahim')
from draws
-- About one sale per product every eight days, busier around the harvest months.
where r_sell < 0.12 * (1 + 0.25 * sin(2 * pi() * d / 365.0));

-- ---------------------------------------------------------------------------
-- Expenses: the mockup's ten recent ones, plus regular older spending.
-- ---------------------------------------------------------------------------
insert into public.expenses (farm_id, category, description, amount_kobo, spent_on, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.cat, v.what, v.naira * 100, current_date - v.days_ago,
       '0d000000-0000-4000-8000-000000000002'
from (values
  (0,  'Feed',                   'Layer mash, 60 bags',        312000),
  (1,  'Fuel and power',         'Diesel for generator',       86000),
  (2,  'Labour',                 'Weekly wages, field crew',   240000),
  (3,  'Vet and health',         'Vaccines and dewormer',      64000),
  (5,  'Seed and agrochemicals', 'NPK fertiliser, 20 bags',    168000),
  (6,  'Transport',              'Delivery van and fuel',      54000),
  (8,  'Feed',                   'Fish feed, 30 bags',         225000),
  (9,  'Labour',                 'Weekly wages, farm hands',   240000),
  (12, 'Seed and agrochemicals', 'Herbicide, 10 litres',       47000),
  (14, 'Fuel and power',         'Pump servicing and diesel',  73000)
) v (days_ago, cat, what, naira);

insert into public.expenses (farm_id, category, description, amount_kobo, spent_on, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.cat, v.what,
       round(v.naira * (0.85 + 0.3 * random())) * 100, current_date - d,
       '0d000000-0000-4000-8000-000000000002'
from generate_series(15, 365) d
join (values
  (7,  0, 'Labour',                 'Weekly wages',             240000),
  (5,  1, 'Feed',                   'Feed delivery',            250000),
  (7,  3, 'Fuel and power',         'Diesel',                   80000),
  (14, 4, 'Vet and health',         'Vet supplies',             60000),
  (30, 9, 'Seed and agrochemicals', 'Fertiliser and chemicals', 160000),
  (7,  5, 'Transport',              'Deliveries',               50000)
) v (every_days, offset_days, cat, what, naira) on d % v.every_days = v.offset_days;

-- ---------------------------------------------------------------------------
-- Tasks (mockup S.tasks). Times are farm-local (Africa/Lagos).
-- ---------------------------------------------------------------------------
insert into public.tasks (farm_id, title, assigned_to, field_id, livestock_group_id, due_at, priority, done_at, done_by, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.title, w.id,
       (select id from public.fields where farm_id = 'fd000000-0000-4000-8000-000000000001' and name = v.field),
       (select id from public.livestock_groups where farm_id = 'fd000000-0000-4000-8000-000000000001' and name = v.herd),
       ((current_date + v.in_days) + v.at) at time zone 'Africa/Lagos',
       v.priority::public.task_priority,
       case when v.done then now() - interval '1 hour' end,
       case when v.done then w.id end,
       '0d000000-0000-4000-8000-000000000002'
from (values
  ('Irrigate block B1 (tomato)',            'emeka',    'B1', null,              0, time '09:00', 'high',   true),
  ('Harvest plantain in block B3',          'blessing', 'B3', null,              0, time '11:00', 'high',   false),
  ('Repair drip line in D2',                'tunde',    'D2', null,              0, time '12:00', 'high',   false),
  ('Collect and crate eggs, layer house 1', 'grace',    null, 'Layer house 1',   0, time '14:00', 'medium', true),
  ('Spray fungicide on tomato rows',        'ibrahim',  'B1', null,              0, time '15:00', 'high',   false),
  ('Deliver order to Sunrise Hotel',        'ibrahim',  null, null,              0, time '16:00', 'medium', false),
  ('Newcastle booster, broiler batch 7',    'chioma',   null, 'Broiler batch 7', 3, time '09:00', 'medium', false),
  ('Weigh catfish sample, pond 2',          'tunde',    null, 'Fish pond 2',     1, time '10:00', 'low',    false),
  ('Feed the goats, pen G1',                'staff',    null, 'Goat pen G1',     0, time '08:00', 'high',   false),
  ('Clear weeds along block A2',            'staff',    'A2', null,              0, time '13:00', 'medium', false),
  ('Carry egg crates to the store',         'staff',    null, 'Layer house 1',   0, time '16:00', 'low',    false)
) v (title, who, field, herd, in_days, at, priority, done)
join seed_people w on w.key = v.who;

-- Field work log (mockup: weeding, fertiliser, soil sample), as finished tasks.
insert into public.tasks (farm_id, title, assigned_to, field_id, priority, done_at, done_by, created_at, created_by)
select fl.farm_id, v.title, w.id, fl.id, 'medium', now() - make_interval(days => v.ago), w.id, now() - make_interval(days => v.ago), w.id
from public.fields fl
cross join (values ('Weeding completed', 2), ('NPK fertiliser applied', 7), ('Soil sample taken', 15)) v (title, ago)
join seed_people w on w.key = 'emeka'
where fl.farm_id = 'fd000000-0000-4000-8000-000000000001' and fl.stage <> 'fallow';

-- ---------------------------------------------------------------------------
-- Platform admin and two "Book a demo" requests waiting at /admin
-- ---------------------------------------------------------------------------
insert into public.platform_admins (user_id) values ('0d000000-0000-4000-8000-00000000000b');

insert into public.farm_requests (full_name, farm_name, email, phone, state, city, farm_types, team_size,
  color_primary, color_accent, contact_via, best_time, message, created_at)
values
  ('Chinedu Okafor', 'Riverside Poultry', 'chinedu@demo.local', '0803 000 1111', 'Rivers', 'Port Harcourt',
   array['Poultry (layers)', 'Poultry (broilers)'], '6 to 15', '#7A2E0E', '#F2B33D', 'whatsapp', 'Weekdays after 4pm',
   'Feed is our biggest cost and I cannot tell where it goes. Also want to track vaccinations.', now() - interval '3 hours'),
  ('Halima Bello', 'Bello Fish & Crops', 'halima@demo.local', '0805 000 2222', 'Kaduna', 'Zaria',
   array['Fish (catfish)', 'Crops'], '2 to 5', null, null, 'phone', null,
   null, now() - interval '1 day');

-- ---------------------------------------------------------------------------
-- Daily animal records, last 30 days (Grace on poultry, Tunde on ponds).
-- Head counts above are already the current ones, so these don't change them.
-- ---------------------------------------------------------------------------
insert into public.livestock_records (id, farm_id, group_id, recorded_on, eggs, eggs_broken, deaths, avg_weight_g, note, created_at, created_by)
select gen_random_uuid(), g.farm_id, g.id, current_date - d,
       case when g.kind = 'Layers' then (1440 + (random() * 90)::int - (d % 7) * 4) end,
       case when g.kind = 'Layers' then (random() * 12)::int end,
       case when g.kind = 'Layers' then (case when random() < 0.25 then 1 else 0 end)
            when g.kind = 'Broilers' then (case when random() < 0.5 then (random() * 2)::int else 0 end)
            when g.kind = 'Catfish' then (case when random() < 0.2 then (random() * 6)::int else 0 end)
            else 0 end,
       case when g.kind = 'Broilers' and d % 7 = 0 then round((2350 - d * 52 + random() * 60)::numeric, 1) end,
       null,
       (current_date - d) + time '07:40', 
       case when g.kind in ('Layers', 'Broilers') then '0d000000-0000-4000-8000-000000000005'::uuid
            else '0d000000-0000-4000-8000-000000000004'::uuid end
from public.livestock_groups g
cross join generate_series(0, 29) d
where g.farm_id = 'fd000000-0000-4000-8000-000000000001' and g.kind in ('Layers', 'Broilers', 'Catfish');

-- ---------------------------------------------------------------------------
-- Vaccination program (the vet chart) for the poultry. Broiler batch 7 is
-- 28 days old: most early doses are given, two are left overdue for the demo.
-- ---------------------------------------------------------------------------
insert into public.health_programs (id, farm_id, name, notes, created_by)
values ('fd000000-0000-4000-8000-0000000000a1', 'fd000000-0000-4000-8000-000000000001', 'Poultry immunization (vet chart)',
        'From a printed vet chart. Check every dose with your vet before relying on it.', '0d000000-0000-4000-8000-000000000001');

insert into public.health_program_steps (farm_id, program_id, day_from, day_to, title, route, remark, created_by)
select 'fd000000-0000-4000-8000-000000000001', 'fd000000-0000-4000-8000-0000000000a1', v.f, v.t, v.title, v.route, v.remark,
       '0d000000-0000-4000-8000-000000000001'
from (values
  (1, null, 'Marek''s disease vaccine', 'S/C', 'Usually given at the hatchery (pullets)'),
  (1, null, 'Newcastle disease vaccine (I/O)', 'I/O', 'Usually given at the hatchery'),
  (1, 7, 'Antibiotics and vitamins', 'Oral', 'First week of life'),
  (9, null, '1st Gumboro vaccine', 'Oral', 'Give multivitamins 2 days before and after'),
  (14, null, '1st Anticoccidiosis', 'Oral', 'Consult your vet'),
  (21, null, '1st Lasota / Bronchitis vaccine', 'Oral', null),
  (28, null, 'E. coli vaccine', 'S/C', 'Pullets only'),
  (31, null, 'Broilers: switch to finisher feed', null, 'Broilers only'),
  (35, null, '2nd Gumboro vaccine', 'Oral', null),
  (37, null, '2nd Lasota / Bronchitis vaccine', 'Oral', 'Repeat medication and consult vet'),
  (42, null, 'Anticoccidiosis', 'Oral', 'Consult vet'),
  (44, null, 'Infectious coryza vaccine', 'S/C', 'Consult vet'),
  (49, null, '3rd Gumboro vaccine', 'Oral', null),
  (51, null, 'Fowl pox vaccine', 'Wing web', null),
  (56, 59, 'Deworming', 'Oral', null),
  (61, null, 'Anticoccidiosis', 'Oral', 'Pullets'),
  (63, null, 'Mycoplasma vaccine', 'S/C', null),
  (63, 70, 'Give growers mash to pullets and cockerels', null, null),
  (63, 70, 'Fowl typhoid vaccine', 'S/C', 'Day not clear on the chart: check with your vet'),
  (63, 70, 'Fowl cholera vaccine', 'S/C', 'Day not clear on the chart: check with your vet'),
  (77, null, '1st ND/K (Newcastle) vaccine', 'I/M', 'Consult vet'),
  (84, null, 'Anticoccidiosis', 'Oral', 'Consult vet'),
  (91, 96, '2nd ND/K (Newcastle) vaccine', 'I/M', null),
  (98, null, 'Debeaking', null, null),
  (112, null, 'Deworming / Lasota', 'Oral', null),
  (126, null, 'Give layers mash', null, 'On the day of 10% total production')
) v (f, t, title, route, remark);

-- The Gumboro and Newcastle doses use the vaccine stock item.
update public.health_program_steps s set item_id = i.id
from public.inventory_items i
where i.farm_id = s.farm_id and i.name = 'Poultry vaccines' and (s.title like '%Gumboro%' or s.title like '%Newcastle%' or s.title like '%Lasota%');

update public.livestock_groups
set program_id = 'fd000000-0000-4000-8000-0000000000a1', started_on = current_date - 28
where farm_id = 'fd000000-0000-4000-8000-000000000001' and name = 'Broiler batch 7';

-- Given on time by Grace, except 1st Anticoccidiosis and 1st Lasota (left overdue).
insert into public.health_doses (id, farm_id, group_id, step_id, given_on, created_at, created_by)
select gen_random_uuid(), g.farm_id, g.id, s.id, g.started_on + s.day_from,
       (g.started_on + s.day_from) + time '08:30', '0d000000-0000-4000-8000-000000000005'
from public.livestock_groups g
join public.health_program_steps s on s.program_id = g.program_id
where g.name = 'Broiler batch 7' and g.farm_id = 'fd000000-0000-4000-8000-000000000001'
  and s.day_from <= 14 and s.title <> '1st Anticoccidiosis';

-- ---------------------------------------------------------------------------
-- Salaries: the team on the payroll, paid every month since August, except
-- this month (some due, one late) for the demo.
-- ---------------------------------------------------------------------------
insert into public.payroll_people (farm_id, name, user_id, job_title, monthly_kobo, pay_day, started_on, created_by)
select 'fd000000-0000-4000-8000-000000000001', v.name, p.id, v.job, v.amount * 100, v.day, date_trunc('month', current_date - interval '4 months')::date,
       '0d000000-0000-4000-8000-000000000001'
from (values
  ('Emeka',    'emeka@demo.local',    'Farm supervisor',      150000, 25),
  ('Grace',    'grace@demo.local',    'Poultry attendant',     70000, 25),
  ('Tunde',    'tunde@demo.local',    'Irrigation and ponds',  70000, 25),
  ('Blessing', 'blessing@demo.local', 'Harvest lead',          65000, 28),
  ('Ibrahim',  'ibrahim@demo.local',  'Drivers and sales',     80000, 28),
  ('Chioma',   'chioma@demo.local',   'Animal health',         75000, 28),
  ('Musa',     'staff@demo.local',    'Farm hand',             60000, 1),
  ('Audu (security)', null,           'Night security',        45000, 30)
) v (name, email, job, amount, day)
left join public.profiles p on p.email = v.email;

-- Past months: everyone paid on their pay day (with the matching Salaries expense).
do $pay$
declare
  r record;
  v_exp uuid;
begin
  for r in
    select p.id, p.farm_id, p.name, p.monthly_kobo, m::date as period, app.pay_date(m::date, p.pay_day) as paid_on
    from public.payroll_people p
    cross join generate_series(date_trunc('month', current_date - interval '4 months'), date_trunc('month', current_date - interval '1 month'), interval '1 month') m
    where p.farm_id = 'fd000000-0000-4000-8000-000000000001'
  loop
    insert into public.expenses (farm_id, category, description, amount_kobo, spent_on, created_at, created_by)
    values (r.farm_id, 'Salaries', format('Salary: %s, %s', r.name, to_char(r.period, 'FMMonth YYYY')), r.monthly_kobo, r.paid_on, r.paid_on + time '16:00',
            '0d000000-0000-4000-8000-000000000001')
    returning id into v_exp;
    insert into public.salary_payments (id, farm_id, person_id, period, amount_kobo, paid_on, method, expense_id, created_at, created_by)
    values (gen_random_uuid(), r.farm_id, r.id, r.period, r.monthly_kobo, r.paid_on, 'transfer', v_exp, r.paid_on + time '16:00',
            '0d000000-0000-4000-8000-000000000001');
  end loop;
end
$pay$;

-- Local only: the key that unlocks due_reminders() for the reminder job.
-- Matches CRON_SECRET in .env.local. Never use this value anywhere else.
insert into app.cron_keys (key_hash) values (encode(sha256(convert_to('local-dev-cron-secret-not-for-real-use', 'UTF8')), 'hex'));

drop table seed_people, seed_inv;

end
$seed$;
