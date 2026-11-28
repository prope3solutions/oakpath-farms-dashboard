import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/manage/action-button";
import { Card, Chips, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { SaleQuickAdd } from "@/components/manage/quick-add";
import { loadProducts } from "../../home/data";
import { Button } from "@/components/ui/button";
import { requireFarm } from "@/lib/farm";
import { compact, naira, qty } from "@/lib/money";
import { periodFor, todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { setSaleStatusAction, voidSaleAction } from "./actions";

export const metadata: Metadata = { title: "Sales and orders" };

const FILTERS = ["all", "pending", "overdue", "paid", "delivered"] as const;
type Filter = (typeof FILTERS)[number];
const LABEL: Record<Filter, string> = { all: "All", pending: "Not paid", overdue: "Overdue", paid: "Paid", delivered: "Delivered" };
const TONE: Record<string, PillTone> = { pending: "warn", overdue: "bad", paid: "good", delivered: "mute" };

function daysAgo(iso: string, today: string) {
  const n = Math.round((Date.parse(today) - Date.parse(iso)) / 86400000);
  return n <= 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`;
}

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
        <Stat label="Orders" value={s?.orders ?? 0} color="#4CB04A" note="Last 30 days" />
        <Stat label="Collected" value={compact(s?.collected_kobo ?? 0)} color="#B0CB38" note="Paid or delivered" />
        <Stat label="Still to collect" value={compact(s?.to_collect_kobo ?? 0)} color="#FFC954" note="Not paid yet" />
        <Stat label="Overdue" value={compact(s?.overdue_kobo ?? 0)} color="#D4503A" note={`${s?.overdue_count ?? 0} orders past their due date`} />
      </StatRow>

      <Card>
        <form action="/sales" className="mb-4 flex flex-wrap gap-2">
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <label className="relative w-full max-w-sm">
            <span className="sr-only">Search orders</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} type="search" placeholder="Search customer or product"
              className="h-11 w-full rounded-lg border border-input bg-white pr-3 pl-9 outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
          </label>
          <Button type="submit" variant="outline" size="lg" className="h-11">Search</Button>
        </form>
        <Chips label="Filter by status" items={FILTERS.map((f) => ({ href: href(f), text: LABEL[f], current: f === status }))} />

        {shownSales.length ? (
          <>
          <ul>
            {shownSales.map((o) => {
              const overdue = o.status === "pending" && o.due_on !== null && o.due_on < today;
              const shown = overdue ? "overdue" : o.status;
              return (
                <li key={o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-b px-1 py-3 last:border-b-0 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.4fr)_120px_110px_100px_auto]">
                  <span className="min-w-0">
                    <b className="block truncate">{o.customer_name || "Walk-in customer"}</b>
                    <span className="block text-[13px] text-muted-foreground">#{o.id.slice(0, 6).toUpperCase()}</span>
                  </span>
                  <span className="text-right font-semibold tabular md:order-3">{naira(o.amount_kobo)}</span>
                  <span className="min-w-0 md:order-2">
                    {o.product?.name}
                    <span className="block text-[13px] text-muted-foreground">
                      {qty(o.quantity)} × {o.product?.unit}
                    </span>
                  </span>
                  <span className="justify-self-end md:order-5 md:justify-self-start">
                    <Pill tone={TONE[shown]}>{shown === "pending" ? "Not paid" : LABEL[shown as Filter]}</Pill>
                  </span>
                  <span className="text-[13px] text-muted-foreground md:order-4 md:text-sm">
                    {daysAgo(o.sold_on, today)}
                    {overdue && o.due_on ? <span className="block text-bad">Due {new Date(`${o.due_on}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</span> : null}
                  </span>
                  <span className="flex flex-wrap justify-end gap-1 md:order-6">
                    {o.status === "pending" ? <ActionButton action={setSaleStatusAction.bind(null, o.id, "paid")}>Mark paid</ActionButton> : null}
                    {o.status === "paid" ? <ActionButton action={setSaleStatusAction.bind(null, o.id, "delivered")}>Mark delivered</ActionButton> : null}
                    <ActionButton action={voidSaleAction.bind(null, o.id)} variant="ghost" confirm="Undo this sale? It was recorded by mistake and should not count.">
                      Undo
                    </ActionButton>
                  </span>
                </li>
              );
            })}
          </ul>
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
