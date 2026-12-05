import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/manage/action-button";
import { FillBar } from "@/components/charts/fill-bar";
import { Card, Chips, Empty, Screen } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { PhotoThumb } from "@/components/photo-picker";
import { loadPhotos } from "@/lib/photos";
import { ExpenseQuickAdd } from "@/components/manage/quick-add";
import { loadExpenseCategories } from "../../home/data";
import { requireFarm } from "@/lib/farm";
import { compact, naira } from "@/lib/money";
import { addDays, periodFor, shortDate, todayIn, weekStart } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { voidExpenseAction } from "./actions";

export const metadata: Metadata = { title: "Expenses" };

// Mockup colours for its six categories; anything the farm adds gets a neutral one.
const COLOURS: Record<string, string> = {
  feed: "#4CB04A",
  labour: "#FFC954",
  "seed and agrochemicals": "#B0CB38",
  "fuel and power": "#0D3B1E",
  "vet and health": "#6F9C8E",
  transport: "#D98B3A",
};
const EXTRA = ["#8AA29A", "#C2A66B", "#7E9C5A", "#A9B5A0"];
const colourFor = (cat: string, i: number) => COLOURS[cat.toLowerCase()] ?? EXTRA[i % EXTRA.length];
// Expenses are tracked by the week (Monday to Sunday). Pick one week, or add a few weeks together.
const RANGES = [["4w", "4 weeks"], ["12w", "12 weeks"], ["12m", "12 months"]] as const;
type RangeKey = (typeof RANGES)[number][0];
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const categories = await loadExpenseCategories(farm.id);
  const sp = await searchParams;
  const cat = typeof sp.cat === "string" ? sp.cat.slice(0, 60) : "";
  const limit = Math.min(300, Math.max(40, Math.floor(Number(sp.limit) || 40)));
  const today = todayIn(farm.timezone);
  const thisWeek = weekStart(today);
  // One week (default: this week), or a run of weeks / months.
  const wanted = typeof sp.w === "string" && ISO.test(sp.w) ? weekStart(sp.w) : null;
  const rangeKey = RANGES.find(([k]) => k === sp.range)?.[0] ?? null;
  const view: { kind: "week"; start: string } | { kind: "range"; key: RangeKey } = rangeKey ? { kind: "range", key: rangeKey } : { kind: "week", start: wanted && wanted <= thisWeek ? wanted : thisWeek };
  const period =
    view.kind === "week"
      ? { from: view.start, to: addDays(view.start, 6), name: view.start === thisWeek ? "This week" : view.start === addDays(thisWeek, -7) ? "Last week" : `Week of ${shortDate(view.start)}` }
      : view.key === "4w"
        ? { from: addDays(thisWeek, -21), to: addDays(thisWeek, 6), name: "The last 4 weeks" }
        : view.key === "12w"
          ? { from: addDays(thisWeek, -77), to: addDays(thisWeek, 6), name: "The last 12 weeks" }
          : { from: periodFor("12m", today).from, to: today, name: "The last 12 months" };
  const supabase = await createClient();

  let list = supabase
    .from("expenses")
    .select("id, category, description, amount_kobo, spent_on, note, who:profiles!expenses_created_by_fkey(full_name)")
    .eq("farm_id", farm.id)
    .is("deleted_at", null)
    .gte("spent_on", period.from)
    .lte("spent_on", period.to)
    .order("spent_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit + 1);
  if (cat) list = list.eq("category", cat);

  const [{ data: byCat }, { data: rows, error }, { data: weeks }] = await Promise.all([
    supabase.rpc("expenses_by_category", { p_farm: farm.id, p_from: period.from, p_to: period.to }),
    list,
    supabase.rpc("expenses_weekly", { p_farm: farm.id, p_weeks: 8 }),
  ]);
  if (error) throw new Error(error.message);
  const cats = byCat ?? [];
  const more = (rows?.length ?? 0) > limit;
  const shown = (rows ?? []).slice(0, limit);
  const total = cats.reduce((s, c) => s + c.total_kobo, 0);
  const receipts = await loadPhotos(farm.id, "expense", shown.map((e) => e.id));
  const max = Math.max(1, ...cats.map((c) => c.total_kobo));
  const colour = new Map(cats.map((c, i) => [c.category, colourFor(c.category, i)]));
  // Links keep the week (or range) you are looking at and the category you picked.
  const linkTo = (v: typeof view, c: string) => {
    const u = new URLSearchParams();
    if (v.kind === "range") u.set("range", v.key);
    else if (v.start !== thisWeek) u.set("w", v.start);
    if (c) u.set("cat", c);
    const q = u.toString();
    return q ? `/expenses?${q}` : "/expenses";
  };
  const link = (c: string) => linkTo(view, c);
  const weekRows = weeks ?? [];
  const maxWeek = Math.max(1, ...weekRows.map((w) => w.total_kobo));
  const nowTotal = weekRows.at(-1)?.total_kobo ?? 0;
  const lastTotal = weekRows.at(-2)?.total_kobo ?? 0;
  const weekLabel = (start: string) => (start === thisWeek ? "This week" : start === addDays(thisWeek, -7) ? "Last week" : `${shortDate(start)} to ${shortDate(addDays(start, 6))}`);

  return (
    <Screen>
      <PageHeader title="Expenses" subtitle={`Money spent, week by week. Showing: ${period.name.toLowerCase().replace(/^the /, "the ")}.`}>
        <ExpenseQuickAdd categories={categories} />
      </PageHeader>
      <Chips
        label="Time"
        items={[
          { href: linkTo({ kind: "week", start: thisWeek }, cat), text: "This week", current: view.kind === "week" && view.start === thisWeek },
          { href: linkTo({ kind: "week", start: addDays(thisWeek, -7) }, cat), text: "Last week", current: view.kind === "week" && view.start === addDays(thisWeek, -7) },
          ...RANGES.map(([k, t]) => ({ href: linkTo({ kind: "range", key: k }, cat), text: t, current: view.kind === "range" && view.key === k })),
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card
          className="lg:order-2 lg:col-span-5"
          title="Week by week"
          aside={nowTotal || lastTotal ? `${naira(nowTotal)} this week · ${naira(lastTotal)} last week` : undefined}
        >
          <ul className="grid gap-1">
            {[...weekRows].reverse().map((w, i) => {
              const on = view.kind === "week" && view.start === w.week_start;
              return (
                <li key={w.week_start}>
                  <Link
                    href={linkTo({ kind: "week", start: w.week_start }, cat)}
                    aria-current={on ? "true" : undefined}
                    className="grid grid-cols-[minmax(0,118px)_1fr_auto] items-center gap-2.5 rounded-lg px-1.5 py-1.5 text-sm hover:bg-canvas aria-[current=true]:bg-tint"
                  >
                    <span className={`truncate ${on ? "font-bold" : ""}`}>{weekLabel(w.week_start)}</span>
                    <span className="h-[9px] overflow-hidden rounded-full bg-tint">
                      <FillBar key={`wk-${w.week_start}-${w.total_kobo}`} percent={(w.total_kobo / maxWeek) * 100} color="#4CB04A" delay={i * 50} />
                    </span>
                    <span className="font-semibold tabular">{w.total_kobo ? compact(w.total_kobo) : "0"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="lg:order-3 lg:col-span-5" title="By category" aside={`${period.name}: ${naira(total)}`}>
          {cats.length ? (
            <ul className="grid gap-3">
              {cats.map((c, i) => (
                <li key={c.category}>
                  <Link href={link(c.category === cat ? "" : c.category)} className="grid grid-cols-[minmax(0,130px)_1fr_auto] items-center gap-2.5 rounded-lg py-0.5 text-sm hover:bg-canvas">
                    <span className={`truncate ${c.category === cat ? "font-bold" : ""}`}>{c.category}</span>
                    <span className="h-[9px] overflow-hidden rounded-full bg-tint">
                      <FillBar key={`${period.from}-${period.to}-${c.category}`} percent={(c.total_kobo / max) * 100} color={colour.get(c.category) ?? "#A9B5A0"} delay={i * 60} />
                    </span>
                    <span className="font-semibold tabular">{compact(c.total_kobo)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing spent in this time.</Empty>
          )}
        </Card>

        <Card className="lg:order-1 lg:col-span-7 lg:row-span-2" title={cat ? cat : period.name} aside={cat ? <Link href={link("")} className="font-semibold text-forest underline underline-offset-4">Show all</Link> : `${more ? `${limit}+` : shown.length} entries`}>
          {shown.length ? (
            <>
            <ul>
              {shown.map((e) => (
                <li key={e.id} className="flex items-center gap-3 border-b py-3 last:border-b-0">
                  <span className="size-[9px] shrink-0 rounded-full" style={{ background: colour.get(e.category) ?? "#A9B5A0" }} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{e.description}</span>
                    <span className="block text-[13px] text-muted-foreground">
                      {new Date(`${e.spent_on}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })} · {e.category}
                      {e.who?.full_name ? ` · ${e.who.full_name}` : ""}
                    </span>
                  </span>
                  {receipts.get(e.id) ? <PhotoThumb url={receipts.get(e.id) as string} label="Receipt" /> : null}
                  <b className="shrink-0 tabular">{naira(e.amount_kobo)}</b>
                  <ActionButton action={voidExpenseAction.bind(null, e.id)} variant="ghost" confirm="Undo this expense? It was recorded by mistake and should not count.">
                    Undo
                  </ActionButton>
                </li>
              ))}
            </ul>
            {more ? (
              <Link href={`${link(cat)}${link(cat).includes("?") ? "&" : "?"}limit=${limit + 40}`} scroll={false} className="mt-3 flex min-h-11 items-center justify-center rounded-xl border font-semibold text-forest hover:bg-canvas">
                Show 40 more
              </Link>
            ) : null}
            </>
          ) : (
            <Empty>No expenses here yet.</Empty>
          )}
        </Card>
      </div>
    </Screen>
  );
}
