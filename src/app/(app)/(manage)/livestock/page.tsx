import { Plus, Syringe } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CountBars } from "@/components/charts/count-bars";
import { Card, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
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
  const today = todayIn(farm.timezone);
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 29 * 86400000).toISOString().slice(0, 10);
  const [{ data: groups, error }, { data: summary }, { data: health }, { data: people }, { data: daily }, { data: stats }, { data: schedule }] = await Promise.all([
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
    supabase.rpc("livestock_daily", { p_farm: farm.id, p_from: from, p_to: today }),
    supabase.rpc("livestock_group_stats", { p_farm: farm.id }),
    supabase.rpc("health_schedule", { p_farm: farm.id }),
  ]);
  if (error) throw new Error(error.message);
  const list = groups ?? [];
  const kinds = summary ?? [];
  const name = new Map((people ?? []).map((p) => [p.user_id, p.person?.full_name || "Staff"]));
  const toWatch = list.filter((g) => g.status !== "healthy").length;
  const days = daily ?? [];
  const stat = new Map((stats ?? []).map((x) => [x.group_id, x]));
  const eggsToday = Number(days.at(-1)?.eggs ?? 0);
  const eggs7 = days.slice(-7).reduce((t, d) => t + Number(d.eggs), 0);
  const deaths7 = days.slice(-7).reduce((t, d) => t + Number(d.deaths), 0);
  const hasEggs = days.some((d) => Number(d.eggs) > 0);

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
      <PageHeader title="Livestock" subtitle="Poultry, animals and fish ponds.">
        <Button asChild size="lg" variant="outline">
          <Link href="/livestock/health">
            <Syringe /> Vaccination program
          </Link>
        </Button>
      </PageHeader>

      <StatRow>
        {kinds.slice(0, 3).map((k, i) => (
          <Stat key={k.kind} label={k.kind} value={qty(Number(k.head_count))} color={TILE_COLOURS[i]} note={`${k.groups} group${k.groups === 1 ? "" : "s"}`} />
        ))}
        {Array.from({ length: Math.max(0, 3 - kinds.length) }, (_, i) => (
          <Stat key={`blank-${i}`} label="Animals" value="–" color={TILE_COLOURS[kinds.length + i]} />
        ))}
        <Stat label="Groups to watch" value={toWatch} color="#D4503A" note={deaths7 ? `${deaths7} died in the last 7 days` : undefined} />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        {hasEggs ? (
          <Card className="lg:col-span-12" title="Eggs collected" aside={`Today ${eggsToday.toLocaleString("en-NG")} · last 7 days ${eggs7.toLocaleString("en-NG")} (${Math.round(eggs7 / 7).toLocaleString("en-NG")} a day)`}>
            <CountBars days={days.map((d) => d.day)} values={days.map((d) => Number(d.eggs))} label="Eggs collected per day, last 30 days" />
          </Card>
        ) : null}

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
                    <span className="col-span-2 text-sm text-muted-foreground sm:order-4 sm:col-span-1">
                      {(() => {
                        const s = stat.get(g.id);
                        const bits = [
                          s && Number(s.eggs_today) ? `${Number(s.eggs_today).toLocaleString("en-NG")} eggs today` : null,
                          s?.lay_rate_7d ? `lay rate ${s.lay_rate_7d}%` : null,
                          s && Number(s.deaths_7d) ? `${s.deaths_7d} died this week` : null,
                          s?.last_weight_g ? `avg ${Number(s.last_weight_g).toLocaleString("en-NG")} g` : null,
                        ].filter(Boolean);
                        return bits.length ? bits.join(" · ") : g.notes;
                      })()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No livestock groups yet. Add one below.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-4" title="Vaccines and medicine" aside={<Link href="/livestock/health" className="font-semibold text-forest underline underline-offset-4">Open</Link>}>
          {(() => {
            const due = (schedule ?? []).filter((r) => r.status === "overdue" || r.status === "due" || r.status === "soon").slice(0, 8);
            if (!due.length) return <Empty>{(schedule ?? []).length ? "Nothing due this week." : "No vaccination program yet. Open it to load your vet's chart."}</Empty>;
            const tone = { overdue: "bad", due: "warn", soon: "mute" } as Record<string, PillTone>;
            const text = { overdue: "Overdue", due: "Due now", soon: "This week" } as Record<string, string>;
            return (
              <ul className="mb-4 grid gap-3">
                {due.map((r) => (
                  <li key={`${r.group_id}-${r.step_id}`} className="flex items-start justify-between gap-3">
                    <span>
                      {r.title}
                      <small className="block text-muted-foreground">{r.group_name}</small>
                    </span>
                    <Pill tone={tone[r.status]}>{text[r.status]}</Pill>
                  </li>
                ))}
              </ul>
            );
          })()}
          <p className="mt-2 mb-2 border-t pt-3 text-sm font-semibold text-muted-foreground">Tasks linked to a group</p>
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
