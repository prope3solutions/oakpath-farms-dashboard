import type { Metadata } from "next";
import Link from "next/link";
import { BackLink, Card, Chips, Empty, Pill, Screen } from "@/components/manage/ui";
import { requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { parseActivityRange, RANGES, rangeDates } from "./range";

export const metadata: Metadata = { title: "Staff activity" };

const ROLE = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;

function lastSeen(iso: string | null, timezone: string, today: string) {
  if (!iso) return "Never recorded anything";
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date(iso));
  const time = new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: timezone });
  const n = Math.round((Date.parse(today) - Date.parse(day)) / 86400000);
  if (n === 0) return `Last active today at ${time}`;
  if (n === 1) return `Last active yesterday at ${time}`;
  return `Last active ${n} days ago`;
}

/** Owners and managers: what each person recorded and which tasks they finished or missed. */
export default async function ActivityPage({ searchParams }: PageProps<"/team/activity">) {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const sp = await searchParams;
  const range = parseActivityRange(sp.range);
  const today = todayIn(farm.timezone);
  const { from, to } = rangeDates(range, today);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("staff_activity", { p_farm: farm.id, p_from: from, p_to: to });
  if (error) throw new Error(error.message);
  const people = data ?? [];

  return (
    <Screen>
      <BackLink href="/team">Team and tasks</BackLink>
      <div className="mt-1 mb-4">
        <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">Staff activity</h1>
        <p className="mt-1 text-muted-foreground">What each person recorded, and the tasks they finished or missed. Tap a name for their full timeline.</p>
      </div>
      <Chips label="Date range" items={RANGES.map(([k, t]) => ({ href: k === "7d" ? "/team/activity" : `/team/activity?range=${k}`, text: t, current: k === range }))} />

      <Card title="People" aside={range === "today" ? "Today" : `${from} to ${to}`}>
        {people.length ? (
          <ul className="grid gap-1">
            {people.map((p) => {
              const total = Number(p.stock_entries) + Number(p.sales) + Number(p.expenses) + Number(p.animal_records) + Number(p.doses) + Number(p.tasks_done);
              const bits = [
                [p.stock_entries, "stock"],
                [p.sales, "sales"],
                [p.expenses, "expenses"],
                [p.animal_records, "animal records"],
                [p.doses, "doses given"],
                [p.tasks_done, "tasks done"],
              ]
                .filter(([n]) => Number(n) > 0)
                .map(([n, label]) => `${n} ${label}`);
              return (
                <li key={p.user_id}>
                  <Link
                    href={`/team/activity/${p.user_id}${range === "7d" ? "" : `?range=${range}`}`}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-xl border-b px-2 py-3 last:border-b-0 hover:bg-canvas"
                  >
                    <span className="min-w-0">
                      <b>{p.full_name || "Unnamed"}</b>
                      <span className="text-muted-foreground"> · {p.job_title || ROLE[p.role]}</span>
                      <small className="block text-muted-foreground">{lastSeen(p.last_active, farm.timezone, today)}</small>
                    </span>
                    <span className="text-right">
                      <b className="text-2xl tabular">{total}</b>
                      <small className="block text-muted-foreground">entries</small>
                    </span>
                    <span className="col-span-2 flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                      {bits.length ? bits.join(" · ") : "Nothing recorded in this period"}
                      {Number(p.tasks_missed) ? <Pill tone="bad">{p.tasks_missed} task{Number(p.tasks_missed) === 1 ? "" : "s"} missed</Pill> : null}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty>No one in the farm yet. Invite your staff from Team and tasks.</Empty>
        )}
      </Card>
    </Screen>
  );
}
