import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink, Card, Chips, Empty, Pill, type PillTone, Screen } from "@/components/manage/ui";
import { requireFarm } from "@/lib/farm";
import { naira } from "@/lib/money";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { parseActivityRange, RANGES, rangeDates } from "../range";

export const metadata: Metadata = { title: "Staff timeline" };
const UUID = /^[0-9a-f-]{36}$/i;

const KIND: Record<string, { text: string; tone: PillTone }> = {
  stock: { text: "Stock", tone: "mute" },
  sale: { text: "Sale", tone: "good" },
  expense: { text: "Expense", tone: "warn" },
  animals: { text: "Animals", tone: "mute" },
  dose: { text: "Vaccine", tone: "good" },
  task: { text: "Task", tone: "good" },
};

/** One person's entries, day by day. */
export default async function TimelinePage({ params, searchParams }: PageProps<"/team/activity/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const sp = await searchParams;
  const range = parseActivityRange(sp.range);
  const today = todayIn(farm.timezone);
  const { from, to } = rangeDates(range, today);
  const supabase = await createClient();
  const [{ data: member }, { data: rows, error }, { data: missed }] = await Promise.all([
    supabase.from("memberships").select("role, job_title, person:profiles!memberships_user_id_fkey(full_name, email)").eq("farm_id", farm.id).eq("user_id", id).maybeSingle(),
    supabase.rpc("staff_timeline", { p_farm: farm.id, p_user: id, p_from: from, p_to: to }),
    supabase
      .from("tasks")
      .select("id, title, due_at")
      .eq("farm_id", farm.id)
      .eq("assigned_to", id)
      .is("deleted_at", null)
      .is("done_at", null)
      .lt("due_at", new Date().toISOString())
      .order("due_at", { ascending: false })
      .limit(20),
  ]);
  if (!member) notFound();
  if (error) throw new Error(error.message);

  const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: farm.timezone }).format(new Date(iso));
  const days = new Map<string, NonNullable<typeof rows>>();
  for (const r of rows ?? []) {
    const d = dayOf(r.at);
    days.set(d, [...(days.get(d) ?? []), r]);
  }
  const dayTitle = (d: string) => {
    const n = Math.round((Date.parse(today) - Date.parse(d)) / 86400000);
    const label = new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" });
    return n === 0 ? `Today, ${label}` : n === 1 ? `Yesterday, ${label}` : label;
  };
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: farm.timezone });
  const name = member.person?.full_name || member.person?.email || "Staff";

  return (
    <Screen>
      <BackLink href={`/team/activity${range === "7d" ? "" : `?range=${range}`}`}>Staff activity</BackLink>
      <div className="mt-1 mb-4">
        <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">{name}</h1>
        <p className="mt-1 text-muted-foreground">
          {member.job_title || { owner: "Owner", manager: "Manager", worker: "Staff" }[member.role]} · {(rows ?? []).length} entries in this period
        </p>
      </div>
      <Chips
        label="Date range"
        items={RANGES.map(([k, t]) => ({ href: k === "7d" ? `/team/activity/${id}` : `/team/activity/${id}?range=${k}`, text: t, current: k === range }))}
      />

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <div className="grid gap-[18px] lg:col-span-8">
          {days.size ? (
            [...days.entries()].map(([d, list]) => (
              <Card key={d} title={dayTitle(d)} aside={`${list.length} entr${list.length === 1 ? "y" : "ies"}`}>
                <ul>
                  {list.map((r, i) => (
                    <li key={`${r.at}-${i}`} className="grid grid-cols-[52px_minmax(0,1fr)_auto] items-start gap-3 border-b py-2.5 last:border-b-0">
                      <time className="text-sm text-muted-foreground tabular" dateTime={r.at}>
                        {time(r.at)}
                      </time>
                      <span className="min-w-0">
                        {r.text}
                        {r.amount_kobo !== null ? <b className="ml-1 tabular">{naira(Number(r.amount_kobo))}</b> : null}
                      </span>
                      <Pill tone={KIND[r.kind]?.tone ?? "mute"}>{KIND[r.kind]?.text ?? r.kind}</Pill>
                    </li>
                  ))}
                </ul>
              </Card>
            ))
          ) : (
            <Card>
              <Empty>Nothing recorded in this period.</Empty>
            </Card>
          )}
        </div>
        <Card className="lg:col-span-4" title="Tasks missed" aside="Past due, not done">
          {missed && missed.length ? (
            <ul>
              {missed.map((t) => (
                <li key={t.id} className="flex justify-between gap-3 border-b py-2.5 last:border-b-0">
                  <span>{t.title}</span>
                  <span className="shrink-0 text-sm text-bad">{t.due_at ? new Date(t.due_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone }) : ""}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>None. Every task given to {name.split(" ")[0]} is done or not due yet.</Empty>
          )}
        </Card>
      </div>
    </Screen>
  );
}
