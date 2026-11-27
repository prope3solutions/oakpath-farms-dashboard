import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { qty } from "@/lib/money";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { GroupForm } from "./forms";
import { STATUS } from "./status";

export const metadata: Metadata = { title: "Livestock" };

const TILE_COLOURS = ["#FFC954", "#4CB04A", "#0D3B1E"];

export default async function LivestockPage() {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const [{ data: groups, error }, { data: summary }, { data: health }, { data: people }] = await Promise.all([
    supabase.from("livestock_groups").select("id, name, kind, head_count, status, notes").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase.rpc("livestock_summary", { p_farm: farm.id }),
    supabase
      .from("tasks")
      .select("id, title, due_at, assigned_to, herd:livestock_groups!inner(name)")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .is("done_at", null)
      .not("livestock_group_id", "is", null)
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(8),
    supabase.from("memberships").select("user_id, person:profiles!memberships_user_id_fkey(full_name)").eq("farm_id", farm.id),
  ]);
  if (error) throw new Error(error.message);
  const list = groups ?? [];
  const kinds = summary ?? [];
  const name = new Map((people ?? []).map((p) => [p.user_id, p.person?.full_name || "Staff"]));
  const today = todayIn(farm.timezone);
  const toWatch = list.filter((g) => g.status !== "healthy").length;

  const dueLabel = (iso: string | null): { text: string; tone: PillTone } => {
    if (!iso) return { text: "No date", tone: "mute" };
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: farm.timezone }).format(new Date(iso));
    const n = Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
    if (n < 0) return { text: "Overdue", tone: "bad" };
    if (n === 0) return { text: "Today", tone: "bad" };
    return { text: `In ${n} day${n === 1 ? "" : "s"}`, tone: n < 5 ? "warn" : "mute" };
  };

  return (
    <Screen>
      <PageHeader title="Livestock" subtitle="Poultry, animals and fish ponds." />

      <StatRow>
        {kinds.slice(0, 3).map((k, i) => (
          <Stat key={k.kind} label={k.kind} value={qty(Number(k.head_count))} color={TILE_COLOURS[i]} note={`${k.groups} group${k.groups === 1 ? "" : "s"}`} />
        ))}
        {Array.from({ length: Math.max(0, 3 - kinds.length) }, (_, i) => (
          <Stat key={`blank-${i}`} label="Animals" value="–" color={TILE_COLOURS[kinds.length + i]} />
        ))}
        <Stat label="Groups to watch" value={toWatch} color="#D4503A" />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-8" title="Groups">
          {list.length ? (
            <ul>
              {list.map((g) => (
                <li key={g.id} className="border-b last:border-b-0">
                  <Link href={`/livestock/${g.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-lg px-1 py-3 hover:bg-canvas sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_100px_minmax(0,1.6fr)_auto]">
                    <b className="min-w-0 truncate">{g.name}</b>
                    <span className="text-right font-semibold tabular sm:order-3">{qty(g.head_count)}</span>
                    <span className="text-muted-foreground sm:order-2">{g.kind}</span>
                    <span className="justify-self-end sm:order-5">
                      <Pill tone={STATUS[g.status].tone}>{STATUS[g.status].label}</Pill>
                    </span>
                    <span className="col-span-2 text-sm text-muted-foreground sm:order-4 sm:col-span-1">{g.notes}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No livestock groups yet. Add one below.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-4" title="Health schedule" aside="Tasks linked to a group">
          {health && health.length ? (
            <ul className="grid gap-3">
              {health.map((t) => {
                const d = dueLabel(t.due_at);
                return (
                  <li key={t.id} className="flex items-start justify-between gap-3">
                    <span>
                      {t.title}
                      <small className="block text-muted-foreground">
                        {t.herd?.name}
                        {t.assigned_to ? ` · ${name.get(t.assigned_to)}` : ""}
                      </small>
                    </span>
                    <Pill tone={d.tone}>{d.text}</Pill>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>Nothing scheduled. Add tasks for a group under Team and tasks.</Empty>
          )}
        </Card>
      </div>

      <details className="mt-[18px] rounded-2xl border bg-card px-5 py-4" open={list.length === 0}>
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
          <Plus className="size-5" /> Add a group
        </summary>
        <div className="mt-4 max-w-2xl">
          <GroupForm />
        </div>
      </details>
    </Screen>
  );
}
