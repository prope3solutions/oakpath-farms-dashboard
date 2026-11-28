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
import { parseRange, periodFor, todayIn } from "@/lib/periods";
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
const RANGES = [["30d", "30 days"], ["90d", "90 days"], ["12m", "12 months"]] as const;

export default async function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const categories = await loadExpenseCategories(farm.id);
  const sp = await searchParams;
  const range = parseRange(sp.range === "7d" ? "30d" : sp.range);
  const cat = typeof sp.cat === "string" ? sp.cat.slice(0, 60) : "";
  const limit = Math.min(300, Math.max(40, Math.floor(Number(sp.limit) || 40)));
  const today = todayIn(farm.timezone);
  const period = periodFor(range, today);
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

  const [{ data: byCat }, { data: rows, error }] = await Promise.all([
    supabase.rpc("expenses_by_category", { p_farm: farm.id, p_from: period.from, p_to: period.to }),
    list,
  ]);
  if (error) throw new Error(error.message);
  const cats = byCat ?? [];
  const more = (rows?.length ?? 0) > limit;
  const shown = (rows ?? []).slice(0, limit);
  const total = cats.reduce((s, c) => s + c.total_kobo, 0);
  const receipts = await loadPhotos(farm.id, "expense", shown.map((e) => e.id));
  const max = Math.max(1, ...cats.map((c) => c.total_kobo));
  const colour = new Map(cats.map((c, i) => [c.category, colourFor(c.category, i)]));
  const link = (r: string, c: string) => {
    const u = new URLSearchParams();
    if (r !== "30d") u.set("range", r);
    if (c) u.set("cat", c);
    const s = u.toString();
    return s ? `/expenses?${s}` : "/expenses";
  };

  return (
    <Screen>
      <PageHeader title="Expenses" subtitle={`Where the money goes, by category. ${period.name}.`}>
        <ExpenseQuickAdd categories={categories} />
      </PageHeader>
      <Chips label="Date range" items={RANGES.map(([k, t]) => ({ href: link(k, cat), text: t, current: k === range }))} />

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:order-2 lg:col-span-5" title="By category" aside={naira(total)}>
          {cats.length ? (
            <ul className="grid gap-3">
              {cats.map((c, i) => (
                <li key={c.category}>
                  <Link href={link(range, c.category === cat ? "" : c.category)} className="grid grid-cols-[minmax(0,130px)_1fr_auto] items-center gap-2.5 rounded-lg py-0.5 text-sm hover:bg-canvas">
                    <span className={`truncate ${c.category === cat ? "font-bold" : ""}`}>{c.category}</span>
                    <span className="h-[9px] overflow-hidden rounded-full bg-tint">
                      <FillBar key={`${range}-${c.category}`} percent={(c.total_kobo / max) * 100} color={colour.get(c.category) ?? "#A9B5A0"} delay={i * 60} />
                    </span>
                    <span className="font-semibold tabular">{compact(c.total_kobo)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No expenses in this period.</Empty>
          )}
        </Card>

        <Card className="lg:order-1 lg:col-span-7" title={cat ? cat : "Recent expenses"} aside={cat ? <Link href={link(range, "")} className="font-semibold text-forest underline underline-offset-4">Show all</Link> : `${more ? `${limit}+` : shown.length} entries`}>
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
              <Link href={`${link(range, cat)}${link(range, cat).includes("?") ? "&" : "?"}limit=${limit + 40}`} scroll={false} className="mt-3 flex min-h-11 items-center justify-center rounded-xl border font-semibold text-forest hover:bg-canvas">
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
