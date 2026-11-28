-- One order can sell several products (eggs and catfish to the same buyer).
-- Each product stays its own sales row, so every total and report works as
-- before; order_id just ties the rows of one order together.
alter table public.sales add column order_id uuid;
create index sales_order_idx on public.sales (farm_id, order_id) where order_id is not null;
