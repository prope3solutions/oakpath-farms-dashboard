import type { Metadata } from "next";
import Link from "next/link";
import { LiveSearch } from "@/components/manage/live-search";
import { OrdersTable } from "@/components/manage/orders-table";
import { Card, Chips, Empty, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { SaleQuickAdd } from "@/components/manage/quick-add";
import { loadProducts } from "../../home/data";
import { requireFarm } from "@/lib/farm";
import { compact } from "@/lib/money";
import { periodFor, todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Sales and orders" };

const FILTERS = ["all", "pending", "overdue", "paid", "delivered"] as const;
type Filter = (typeof FILTERS)[number];
const LABEL: Record<Filter, string> = { all: "All", pending: "Not paid", overdue: "Overdue", paid: "Paid", delivered: "Delivered" };

export default async function SalesPage({ searchParams }: PageProps<"/sales">) {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const products = await loadProducts(farm.id);
  const sp = await searchParams;
  const status: Filter = FILTERS.includes(sp.status as Filter) ? (sp.status as Filter) : "all";
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 80) : "";
  const limit = Math.min(300, Math.max(30, Math.floor(Number(sp.limit) || 30)));
  const today = todayIn(farm.timezone);
  const p30 = periodFor("30d", today);
  const supabase = await createClient();

  // Search matches the customer or the product name.
  let productIds: string[] = [];
  if (q) {
    const { data } = await supabase.from("products").select("id").eq("farm_id", farm.id).ilike("name", `%${q}%`);
    productIds = (data ?? []).map((p) => p.id);
  }

  let list = supabase
    .from("sales")
    .select("id, customer_name, quantity, amount_kobo, status, sold_on, due_on, note, product:products(name, unit)")
    .eq("farm_id", farm.id)
    .is("deleted_at", null)
    .order("sold_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit + 1); // one extra tells us whether there are more
  if (status === "overdue") list = list.eq("status", "pending").lt("due_on", today);
  else if (status !== "all") list = list.eq("status", status);
  if (q) {
    const safe = q.replace(/[%,()]/g, " ");
    list = list.or([`customer_name.ilike.%${safe}%`, productIds.length ? `product_id.in.(${productIds.join(",")})` : null].filter(Boolean).join(","));
  }

  const [{ data: sales, error }, { data: summary }] = await Promise.all([
    list,
    supabase.rpc("sales_summary", { p_farm: farm.id, p_from: p30.from, p_to: p30.to }),
  ]);
  if (error) throw new Error(error.message);
  const s = summary?.[0];
  const more = (sales?.length ?? 0) > limit;
  const shownSales = (sales ?? []).slice(0, limit);
  const moreHref = (() => {
    const u = new URLSearchParams();
    if (status !== "all") u.set("status", status);
    if (q) u.set("q", q);
    u.set("limit", String(limit + 30));
    return `/sales?${u}`;
  })();
  const href = (f: Filter) => {
    const u = new URLSearchParams();
    if (f !== "all") u.set("status", f);
    if (q) u.set("q", q);
    const str = u.toString();
    return str ? `/sales?${str}` : "/sales";
  };

  return (
    <Screen>
      <PageHeader title="Sales and orders" subtitle="Customer orders and what is still unpaid.">
        <SaleQuickAdd products={products} canAddProducts />
      </PageHeader>

      <StatRow>
        <Stat label="Orders" value={s?.orders ?? 0} note="Last 30 days" />
        <Stat label="Collected" value={compact(s?.collected_kobo ?? 0)} note="Paid or delivered" />
        <Stat label="Still to collect" value={compact(s?.to_collect_kobo ?? 0)} note="Not paid yet" />
        <Stat label="Overdue" value={compact(s?.overdue_kobo ?? 0)} note={`${s?.overdue_count ?? 0} orders past their due date`} />
      </StatRow>

      <Card>
        <div className="mb-3">
          <LiveSearch initial={q} label="Search orders" placeholder="Search customer or product" />
        </div>
        <Chips label="Filter by status" items={FILTERS.map((f) => ({ href: href(f), text: LABEL[f], current: f === status }))} />

        {shownSales.length ? (
          <>
          <OrdersTable rows={shownSales} today={today} />
          {more ? (
            <Link href={moreHref} scroll={false} className="mt-3 flex min-h-11 items-center justify-center rounded-xl border font-semibold text-forest hover:bg-canvas">
              Show 30 more
            </Link>
          ) : null}
          </>
        ) : (
          <Empty>{q || status !== "all" ? "No orders match. Clear the search or pick another status." : "No sales yet. Tap New order to record one."}</Empty>
        )}
      </Card>
    </Screen>
  );
}
