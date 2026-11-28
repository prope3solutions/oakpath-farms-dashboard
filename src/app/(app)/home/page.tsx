import { ArrowDownToLine, ArrowUpFromLine, Bird, CircleCheckBig, Receipt, Syringe, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { requireFarm } from "@/lib/farm";
import { naira, qty, withUnit } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Home" };

const ACTIONS = [
  { href: "/home/stock-in", label: "Add stock in", hint: "Feed, seed, fuel arrived", icon: ArrowDownToLine, tone: "bg-forest text-white" },
  { href: "/home/stock-out", label: "Take stock out", hint: "Used or moved something", icon: ArrowUpFromLine, tone: "bg-leaf text-white" },
  { href: "/home/sale", label: "Record sale", hint: "Sold eggs, fish, crops", icon: Receipt, tone: "bg-sun text-forest" },
  { href: "/home/expense", label: "Record expense", hint: "Paid for something", icon: Wallet, tone: "bg-white text-forest border-2 border-line" },
  { href: "/home/animals", label: "Record animals", hint: "Eggs, deaths, feed", icon: Bird, tone: "bg-white text-forest border-2 border-line" },
  { href: "/home/health", label: "Vaccines", hint: "Doses due today", icon: Syringe, tone: "bg-white text-forest border-2 border-line" },
  { href: "/home/task", label: "Log task done", hint: "Finished a job", icon: CircleCheckBig, tone: "bg-white text-forest border-2 border-line" },
] as const;

function greeting(timezone: string) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date()));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export default async function WorkerHome() {
  const { farm, user, fullName } = await requireFarm();
  const today = recentToday(farm.id, user.id, farm.timezone);
  const dosesDue = countDosesDue(farm.id);
  const firstName = fullName.split(" ")[0];

  return (
    <>
      <h1 className="text-[32px] leading-tight text-forest">
        {greeting(farm.timezone)}, {firstName}
      </h1>
      <p className="mt-1 text-muted-foreground">What would you like to record?</p>

      <DueBanner count={await dosesDue} />

      <nav aria-label="Record" className="mt-5 grid grid-cols-2 gap-3">
        {ACTIONS.map(({ href, label, hint, icon: Icon, tone }, i) => (
          <Link
            key={href}
            href={href}
            className={`flex min-h-32 flex-col justify-between rounded-2xl p-4 shadow-[0_10px_24px_-18px_rgba(13,59,30,.6)] transition-transform active:scale-[.98] ${tone} ${i === ACTIONS.length - 1 ? "col-span-2 min-h-20 flex-row items-center justify-start gap-4" : ""}`}
          >
            <Icon className="size-8 shrink-0" aria-hidden="true" />
            <span>
              <span className="block text-lg leading-tight font-semibold">{label}</span>
              <span className="mt-0.5 block text-sm opacity-80">{hint}</span>
            </span>
          </Link>
        ))}
      </nav>

      <RecordedToday entries={await today} />
    </>
  );
}

/** Vaccines and medicine due or overdue today, for the banner. */
async function countDosesDue(farmId: string): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("health_schedule", { p_farm: farmId });
  return (data ?? []).filter((r) => r.status === "overdue" || r.status === "due").length;
}

function DueBanner({ count }: { count: number }) {
  if (!count) return null;
  return (
    <Link href="/home/health" className="mt-4 flex items-center gap-3 rounded-2xl border-2 border-bad/30 bg-bad-bg px-4 py-3 font-semibold text-bad">
      <Syringe className="size-6 shrink-0" aria-hidden="true" />
      <span className="flex-1">
        {count} vaccine{count === 1 ? "" : "s"} or medicine due
      </span>
      <span aria-hidden="true">→</span>
    </Link>
  );
}

type Entry = { key: string; at: string; time: string; text: string };

/** The signed-in person's own entries today, newest first. */
async function recentToday(farmId: string, userId: string, timezone: string): Promise<Entry[]> {
  const supabase = await createClient();
  const todayLocal = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();

  const [moves, sales, expenses, tasks, animals] = await Promise.all([
    supabase
      .from("stock_movements")
      .select("id, kind, quantity, created_at, item:inventory_items(name, unit)")
      .eq("farm_id", farmId)
      .eq("created_by", userId)
      .is("deleted_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("sales")
      .select("id, quantity, amount_kobo, created_at, product:products(name, unit)")
      .eq("farm_id", farmId)
      .eq("created_by", userId)
      .is("deleted_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("expenses")
      .select("id, description, amount_kobo, created_at")
      .eq("farm_id", farmId)
      .eq("created_by", userId)
      .is("deleted_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("tasks")
      .select("id, title, done_at")
      .eq("farm_id", farmId)
      .eq("done_by", userId)
      .gte("done_at", since)
      .order("done_at", { ascending: false })
      .limit(10),
    supabase
      .from("livestock_records")
      .select("id, eggs, deaths, feed_quantity, created_at, group:livestock_groups(name)")
      .eq("farm_id", farmId)
      .eq("created_by", userId)
      .is("deleted_at", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const isToday = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date(iso)) === todayLocal;

  const entries: Omit<Entry, "time">[] = [
    ...(moves.data ?? []).map((m) => ({
      key: `m${m.id}`,
      at: m.created_at,
      text: `${m.kind === "in" ? "Stock in" : m.kind === "out" ? "Stock out" : "Stock count"}: ${withUnit(Math.abs(m.quantity), m.item?.unit ?? "")} ${m.item?.name ?? ""}`,
    })),
    ...(sales.data ?? []).map((s) => ({
      key: `s${s.id}`,
      at: s.created_at,
      text: `Sale: ${qty(s.quantity)} ${s.product?.name ?? ""}, ${naira(s.amount_kobo)}`,
    })),
    ...(expenses.data ?? []).map((e) => ({ key: `e${e.id}`, at: e.created_at, text: `Expense: ${e.description}, ${naira(e.amount_kobo)}` })),
    ...(tasks.data ?? []).map((t) => ({ key: `t${t.id}`, at: t.done_at ?? "", text: `Done: ${t.title}` })),
    ...(animals.data ?? []).map((a) => ({
      key: `a${a.id}`,
      at: a.created_at,
      text: `${a.group?.name ?? "Animals"}: ${[a.eggs !== null ? `${a.eggs} eggs` : null, a.deaths ? `${a.deaths} died` : null, a.feed_quantity ? "fed" : null].filter(Boolean).join(", ") || "note"}`,
    })),
  ];
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: timezone });
  return entries
    .filter((e) => e.at && isToday(e.at))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8)
    .map((e) => ({ ...e, time: time(e.at) }));
}

function RecordedToday({ entries }: { entries: Entry[] }) {
  return (
    <section className="mt-8">
      <h2 className="text-2xl text-forest">You recorded today</h2>
      {entries.length === 0 ? (
        <p className="mt-2 rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">Nothing yet. Tap a button above to start.</p>
      ) : (
        <ul className="mt-2 divide-y rounded-xl border bg-white">
          {entries.map((e) => (
            <li key={e.key} className="flex items-baseline justify-between gap-3 px-4 py-3">
              <span className="min-w-0">{e.text}</span>
              <time className="shrink-0 text-sm text-muted-foreground tabular" dateTime={e.at}>
                {e.time}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
