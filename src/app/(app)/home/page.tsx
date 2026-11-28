import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, Banknote, Bird, CircleCheckBig, Syringe, Wallet } from "lucide-react";
import Image from "next/image";
import hens from "@/assets/worker/animals.jpg";
import market from "@/assets/worker/sold.jpg";
import nairaNote from "@/assets/worker/spent.jpg";
import feedBuckets from "@/assets/worker/stock-out.jpg";
import vaccine from "@/assets/worker/vaccines.jpg";
import farmer from "@/assets/landing/pepper-farmer.jpg";
import tomatoes from "@/assets/landing/tomato-harvest.jpg";
import type { Metadata } from "next";
import Link from "next/link";
import { requireFarm } from "@/lib/farm";
import { getT } from "@/lib/i18n";
import { naira, qty, withUnit } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Home" };

type T = Awaited<ReturnType<typeof getT>>;

// Few words, plain words. Each button is a real photo that fades into the card.
const ACTIONS = [
  { href: "/home/stock-in", label: "stockIn", hint: "stockInHint", photo: tomatoes, icon: ArrowDownToLine },
  { href: "/home/stock-out", label: "stockOut", hint: "stockOutHint", photo: feedBuckets, icon: ArrowUpFromLine },
  { href: "/home/sale", label: "sold", hint: "soldHint", photo: market, icon: Banknote },
  { href: "/home/expense", label: "spent", hint: "spentHint", photo: nairaNote, icon: Wallet },
  { href: "/home/animals", label: "animals", hint: "animalsHint", photo: hens, icon: Bird },
  { href: "/home/health", label: "vaccines", hint: "vaccinesHint", photo: vaccine, icon: Syringe },
  { href: "/home/task", label: "jobDone", hint: "jobDoneHint", photo: farmer, icon: CircleCheckBig },
] as const;

function greeting(timezone: string, t: T) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date()));
  return hour < 12 ? t.morning : hour < 17 ? t.afternoon : t.evening;
}

export default async function WorkerHome() {
  const { farm, user, fullName } = await requireFarm();
  const t = await getT();
  const today = recentToday(farm.id, user.id, farm.timezone, t);
  const dosesDue = countDosesDue(farm.id);
  const firstName = fullName.split(" ")[0];

  return (
    <>
      <h1 className="text-[32px] leading-tight text-forest">
        {greeting(farm.timezone, t)}, {firstName}
      </h1>
      <p className="mt-1 text-muted-foreground">{t.prompt}</p>

      <DueBanner count={await dosesDue} t={t} />

      <nav aria-label="Record" className="mt-5 grid grid-cols-2 gap-3">
        {ACTIONS.map(({ href, label, hint, photo, icon: Icon }, i) => {
          const wide = i === ACTIONS.length - 1;
          return (
            <Link
              key={href}
              href={href}
              className={`group relative isolate flex overflow-hidden rounded-3xl bg-forest text-white shadow-[0_18px_34px_-20px_rgba(13,59,30,.8)] ring-1 ring-black/10 transition-transform active:scale-[.97] ${wide ? "col-span-2 min-h-28 items-center" : "min-h-44 items-end"}`}
            >
              <Image
                src={photo}
                alt=""
                fill
                placeholder="blur"
                sizes="(max-width: 576px) 50vw, 280px"
                className="-z-20 object-cover transition-transform duration-500 group-hover:scale-105 group-active:scale-105"
              />
              {/* The photo fades into the card's own colour so the words stay easy to read. */}
              <span
                aria-hidden="true"
                className={`absolute inset-0 -z-10 ${wide ? "bg-gradient-to-r from-forest via-forest/80 to-forest/10" : "bg-gradient-to-t from-forest via-forest/60 to-forest/0"}`}
              />
              <span aria-hidden="true" className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/20 ring-1 ring-white/40 backdrop-blur-sm">
                <Icon className="size-5" />
              </span>
              <span className="p-4">
                <span className="block text-[24px] leading-tight font-semibold tracking-[-.01em]">{t[label]}</span>
                <span className="mt-0.5 block text-[15px] text-white/80">{t[hint]}</span>
              </span>
            </Link>
          );
        })}
      </nav>

      <RecordedToday entries={await today} t={t} />
    </>
  );
}

/** Vaccines and medicine due or overdue today, for the banner. */
async function countDosesDue(farmId: string): Promise<number> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("health_schedule", { p_farm: farmId });
  return (data ?? []).filter((r) => r.status === "overdue" || r.status === "due").length;
}

/** Red card at the top of Home when vaccines or medicine are due. */
function DueBanner({ count, t }: { count: number; t: T }) {
  if (!count) return null;
  return (
    <Link
      href="/home/health"
      className="group relative mt-4 flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-[#7d2416] via-[#a63320] to-[#c9482f] p-4 text-white shadow-[0_18px_34px_-18px_rgba(125,36,22,.9)] ring-1 ring-black/10 transition-transform active:scale-[.98]"
    >
      <span aria-hidden="true" className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-white/10" />
      <span aria-hidden="true" className="relative grid size-14 shrink-0 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/30 backdrop-blur-sm">
        <Syringe className="size-7" />
        <span className="absolute -top-2 -right-2 grid min-w-6 place-items-center rounded-full bg-sun px-1.5 text-[13px] leading-6 font-bold text-[#3a2900] shadow">{count}</span>
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[18px] leading-snug font-semibold">{t.dueTitle(count)}</span>
        <span className="mt-0.5 block text-[14.5px] text-white/80">{t.dueHint}</span>
      </span>
      <span aria-hidden="true" className="relative grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#a63320] transition-transform group-hover:translate-x-0.5">
        <ArrowRight className="size-5" />
      </span>
    </Link>
  );
}

type Entry = { key: string; at: string; time: string; text: string };

/** The signed-in person's own entries today, newest first. */
async function recentToday(farmId: string, userId: string, timezone: string, t: T): Promise<Entry[]> {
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
      text: `${m.kind === "in" ? t.entryStockIn : m.kind === "out" ? t.entryStockOut : t.entryStockCount}: ${withUnit(Math.abs(m.quantity), m.item?.unit ?? "")} ${m.item?.name ?? ""}`,
    })),
    ...(sales.data ?? []).map((s) => ({
      key: `s${s.id}`,
      at: s.created_at,
      text: `${t.entrySale}: ${qty(s.quantity)} ${s.product?.name ?? ""}, ${naira(s.amount_kobo)}`,
    })),
    ...(expenses.data ?? []).map((e) => ({ key: `e${e.id}`, at: e.created_at, text: `${t.entryExpense}: ${e.description}, ${naira(e.amount_kobo)}` })),
    ...(tasks.data ?? []).map((tk) => ({ key: `t${tk.id}`, at: tk.done_at ?? "", text: `${t.entryDone}: ${tk.title}` })),
    ...(animals.data ?? []).map((a) => ({
      key: `a${a.id}`,
      at: a.created_at,
      text: `${a.group?.name ?? t.entryAnimals}: ${[a.eggs !== null ? t.entryEggs(a.eggs) : null, a.deaths ? t.entryDied(a.deaths) : null, a.feed_quantity ? t.entryFed : null].filter(Boolean).join(", ") || t.entryNote}`,
    })),
  ];
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: timezone });
  return entries
    .filter((e) => e.at && isToday(e.at))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 8)
    .map((e) => ({ ...e, time: time(e.at) }));
}

function RecordedToday({ entries, t }: { entries: Entry[]; t: T }) {
  return (
    <section className="mt-8">
      <h2 className="text-2xl text-forest">{t.recordedToday}</h2>
      {entries.length === 0 ? (
        <p className="mt-2 rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">{t.nothingYet}</p>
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
