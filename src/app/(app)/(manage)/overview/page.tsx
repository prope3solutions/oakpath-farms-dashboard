import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BarChart } from "@/components/charts/bar-chart";
import { AnimatedNumber } from "@/components/manage/animated-number";
import { RangeNav } from "@/components/manage/range-nav";
import { Sparkline } from "@/components/charts/sparkline";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { compact, qty, withUnit } from "@/lib/money";
import { parseRange, periodFor, RANGE_KEYS, todayIn } from "@/lib/periods";
import { loadOverview, type Overview } from "./data";

export const metadata: Metadata = { title: "Overview" };

// Mockup colours for the chart series (brand palette, not farm-specific).
const C = { revenue: "#4CB04A", expenses: "#FFC954", net: "var(--forest)", unpaid: "#D98B3A" };
const RANGE_LABEL = { "7d": "7 days", "30d": "30 days", "90d": "90 days", "12m": "12 months" } as const;
const STAGE = {
  growing: { label: "Growing", color: "#4CB04A" },
  ready: { label: "Ready to harvest", color: "#FFC954" },
  fallow: { label: "Fallow", color: "#A9B5A0" },
  attention: { label: "Needs attention", color: "#D4503A" },
} as const;
const PILL = { bad: "bg-bad-bg text-bad", warn: "bg-warn-bg text-warn-ink", good: "bg-good-bg text-[#1F6B2C]", mute: "bg-tint text-[#4C6053]" } as const;

export default async function OverviewPage({ searchParams }: PageProps<"/overview">) {
  const { farm, role } = await requireFarm({ roles: ["owner", "manager"] });
  const range = parseRange((await searchParams).range);
  const period = periodFor(range, todayIn(farm.timezone));
  const d = await loadOverview(farm.id, period);

  const net = d.totals.revenue_kobo - d.totals.expenses_kobo;
  const prevNet = d.prevTotals.revenue_kobo - d.prevTotals.expenses_kobo;
  const hasMoney = d.totals.sales_count + d.totals.expense_count > 0;
  const isNewFarm = !d.hasItems && !d.hasProducts && d.prevTotals.sales_count === 0 && !hasMoney;

  return (
    <main className="mx-auto w-full max-w-[1380px] px-4 pt-5 pb-14 sm:px-8 sm:pt-6">
      <PageHeader title="Farm overview" subtitle={`${farm.name} · ${period.name}`}>
        <RangeNav items={RANGE_KEYS.map((k) => ({ key: k, label: RANGE_LABEL[k], href: k === "30d" ? "/overview" : `/overview?range=${k}` }))} current={range} />
      </PageHeader>

      <div className="overview-body">
      {isNewFarm ? <GetStarted role={role} staffCount={d.staffCount} /> : null}

      <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2 lg:grid-cols-12">
        <Kpi label="Revenue" value={d.totals.revenue_kobo} prev={d.prevTotals.revenue_kobo} goodWhenUp values={d.chart.revenue} empty={d.totals.sales_count === 0 ? "No sales yet" : undefined} />
        <Kpi label="Expenses" value={d.totals.expenses_kobo} prev={d.prevTotals.expenses_kobo} goodWhenUp={false} values={d.chart.expenses} empty={d.totals.expense_count === 0 ? "No expenses yet" : undefined} />
        <Kpi label="Net profit" value={net} prev={prevNet} goodWhenUp values={d.chart.revenue.map((r, i) => r - d.chart.expenses[i])} empty={!hasMoney ? "Nothing recorded yet" : undefined} />
        <Kpi label="Not paid yet" value={d.totals.unpaid_kobo} goodWhenUp={false} note={d.totals.unpaid_kobo > 0 ? "Sales waiting for payment" : "Every sale is paid"} />

        <Card className="lg:col-span-8" title="Revenue and expenses" aside={period.name}>
          {hasMoney ? (
            <>
              <Legend items={[["Revenue", C.revenue], ["Expenses", C.expenses]]} />
              <BarChart
                label={`Revenue and expenses over the ${period.name.toLowerCase()}`}
                labels={d.chart.labels}
                profitRow
                series={[
                  { name: "Revenue", color: C.revenue, values: d.chart.revenue },
                  { name: "Expenses", color: C.expenses, values: d.chart.expenses },
                ]}
              />
            </>
          ) : (
            <Empty>No sales or expenses recorded in this period. Entries made under Record work show up here.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-4" title="Revenue by product" aside={hasMoney ? compact(d.totals.revenue_kobo) : undefined}>
          <ProductMix products={d.products} />
        </Card>

        <Card className="lg:col-span-7" title="Needs your attention" aside={d.alerts.length ? `${d.alerts.length}` : undefined}>
          {d.alerts.length ? (
            <ul className="grid gap-2">
              {d.alerts.slice(0, 8).map((a, i) => (
                <li key={`${a.screen}-${a.ref_id}-${i}`} className="flex gap-3 rounded-xl bg-canvas px-3 py-2.5">
                  <span className="mt-1.5 size-2.5 shrink-0 rounded-full" style={{ background: a.severity === "bad" ? "#D4503A" : "#FFC954" }} aria-hidden="true" />
                  <span className="min-w-0">
                    <b className="block font-semibold">{a.title}</b>
                    <span className="block text-sm text-muted-foreground">{a.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing needs attention right now.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-5" title="Open tasks" aside={`${d.tasks.done_today} done today`}>
          <TaskList d={d} />
        </Card>

        <Card className="lg:col-span-7" title="Fields at a glance">
          {d.fields.length ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
              {d.fields.map((f) => (
                <div key={f.id} className="rounded-xl bg-canvas px-[11px] py-[9px] leading-tight ring-1 ring-black/[.04]">
                  <b className="block">
                    {f.name} · {f.crop ?? "Unplanted"}
                  </b>
                  {f.area_ha !== null ? <small className="text-muted-foreground">{qty(f.area_ha)} ha</small> : null}
                  <span className="mt-0.5 block text-xs font-semibold">{STAGE[f.stage].label}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty>No fields recorded yet. The fields screen comes in the next phase.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-5" title="Livestock">
          {d.livestock.length ? (
            <ul className="grid gap-2.5">
              {d.livestock.map((l) => (
                <li key={l.kind} className="flex items-center justify-between gap-3">
                  <span>
                    {l.kind}
                    {l.needs_attention ? <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${PILL.warn}`}>{l.needs_attention} to check</span> : null}
                  </span>
                  <b className="tabular">{qty(l.head_count)}</b>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No livestock recorded yet. The livestock screen comes in the next phase.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-12" title="Low stock" aside={d.lowStock.length ? `${d.lowStock.length} items` : undefined}>
          {d.lowStock.length ? (
            <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {d.lowStock.map((x) => (
                <li key={x.item_id} className="flex items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate">{x.name}</span>
                    <small className="text-muted-foreground">{withUnit(x.on_hand, x.unit)} left</small>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${PILL.bad}`}>
                    {x.days_left !== null ? `${x.days_left} days` : "Low"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{d.hasItems ? "Nothing is running low." : "No stock items yet. Add them under Record work, Add stock in."}</Empty>
          )}
        </Card>
      </div>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------

function Card({ title, aside, className = "", children }: { title: string; aside?: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`min-w-0 rounded-2xl border bg-card px-5 py-[18px] sm:col-span-2 ${className}`}>
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2.5">
        <h2 className="text-[23px]">{title}</h2>
        {aside ? <span className="text-[13px] text-muted-foreground">{aside}</span> : null}
      </div>
      {children}
    </section>
  );
}

function Kpi({ label, value, prev, goodWhenUp, values, empty, note }: { label: string; value: number; prev?: number; goodWhenUp: boolean; values?: number[]; empty?: string; note?: string }) {
  let delta: React.ReactNode = null;
  if (empty) delta = <span className="text-muted-foreground">{empty}</span>;
  else if (note) delta = <span className="text-muted-foreground">{note}</span>;
  else if (prev !== undefined) {
    if (prev === 0) delta = <span className="text-muted-foreground">No data for the period before</span>;
    else {
      const change = (value - prev) / Math.abs(prev);
      const good = change >= 0 === goodWhenUp;
      delta = (
        <>
          <span className={`font-bold tabular ${good ? "text-good" : "text-bad"}`}>
            {change >= 0 ? "▲" : "▼"} {Math.abs(change * 100).toFixed(1)}%
          </span>
          <span className="text-muted-foreground">vs previous period</span>
        </>
      );
    }
  }
  return (
    // Tight and calm: white, no coloured edge, the figure beside a small trend line in one soft colour.
    <div className="min-w-0 rounded-2xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,40,24,.05),0_10px_28px_-14px_rgba(16,40,24,.18)] ring-1 ring-black/[.04] lg:col-span-3">
      <p className="text-[13.5px] font-medium text-muted-foreground">{label}</p>
      <div className="mt-0.5 flex items-center justify-between gap-3">
        <p className="shrink-0 text-[28px] leading-tight font-bold tracking-[-.01em] tabular">
          <AnimatedNumber value={value} />
        </p>
        {/* Takes whatever room the figure leaves, so a long figure never pushes the line out of the card. */}
        {values && !empty ? (
          <div className="min-w-0 max-w-[96px] flex-1">
            <Sparkline values={values} color="var(--forest-2)" width={84} height={30} className="" fluid />
          </div>
        ) : null}
      </div>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12.5px]">{delta}</p>
    </div>
  );
}

function Legend({ items }: { items: [string, string][] }) {
  return (
    <div className="mb-2 flex flex-wrap gap-4 text-[13px] text-muted-foreground">
      {items.map(([n, c]) => (
        <span key={n} className="flex items-center">
          <i className="mr-1.5 inline-block size-2.5 rounded-[3px]" style={{ background: c }} />
          {n}
        </span>
      ))}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed px-4 py-6 text-center text-muted-foreground">{children}</p>;
}

function ProductMix({ products }: { products: Overview["products"] }) {
  if (!products.length) return <Empty>No sales in this period.</Empty>;
  const top = products.slice(0, 7);
  const max = Math.max(...top.map((p) => p.revenue_kobo), 1);
  return (
    <ul key={top.map((p) => `${p.product_id}:${p.revenue_kobo}`).join(",")} className="grid gap-3">
      {top.map((p, i) => (
        <li key={p.product_id} className="grid grid-cols-[84px_1fr_auto] items-center gap-2.5 text-sm">
          <span className="truncate">{p.name}</span>
          <span className="h-[9px] overflow-hidden rounded-full bg-tint">
            <i className="bar-grow-x block h-full rounded-full bg-leaf" style={{ width: `${(p.revenue_kobo / max) * 100}%`, animationDelay: `${i * 70}ms` }} />
          </span>
          <span className="tabular">{compact(p.revenue_kobo)}</span>
        </li>
      ))}
    </ul>
  );
}

function TaskList({ d }: { d: Overview }) {
  if (!d.openTasks.length) return <Empty>No open tasks.</Empty>;
  const prio = { high: PILL.bad, medium: PILL.warn, low: PILL.mute } as const;
  return (
    <>
      <ul className="divide-y">
        {d.openTasks.map((t) => (
          <li key={t.id} className="flex items-start gap-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block leading-snug">{t.title}</span>
              <small className="block text-muted-foreground">
                {[t.who, t.field ? `field ${t.field}` : null, t.dueAt && new Date(t.dueAt) < new Date() ? "overdue" : null].filter(Boolean).join(" · ")}
              </small>
            </span>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${prio[t.priority]}`}>{t.priority}</span>
          </li>
        ))}
      </ul>
      {d.tasks.open_count > d.openTasks.length ? (
        <p className="mt-2 text-sm text-muted-foreground">and {d.tasks.open_count - d.openTasks.length} more open</p>
      ) : null}
    </>
  );
}

function GetStarted({ role, staffCount }: { role: string; staffCount: number }) {
  const steps = [
    role === "owner" && staffCount <= 1 ? { href: "/team", text: "Invite your staff", sub: "They get a link to join on their phone." } : null,
    { href: "/home/stock-in", text: "Add your first stock items", sub: "Feed, seed, fuel: whatever you keep in store." },
    { href: "/home/sale", text: "Record a sale", sub: "Set up what you sell and its usual price." },
  ].filter((s): s is { href: string; text: string; sub: string } => s !== null);
  return (
    <section className="mb-[18px] rounded-2xl border-2 border-leaf bg-good-bg p-5">
      <h2 className="text-[26px] text-forest">Welcome. Let&apos;s get your farm set up.</h2>
      <p className="mt-1 text-muted-foreground">This page fills in as you and your staff record work.</p>
      <ol className="mt-4 grid gap-2 sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.href}>
            <Link href={s.href} className="flex h-full items-start gap-3 rounded-xl bg-white p-3.5 hover:shadow-[0_6px_16px_-10px_rgba(13,59,30,.5)]">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-forest text-sm font-bold text-white">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <b className="block">{s.text}</b>
                <span className="text-sm text-muted-foreground">{s.sub}</span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-forest" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
