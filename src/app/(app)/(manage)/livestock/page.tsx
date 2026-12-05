import { Syringe } from "lucide-react";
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
import { AddGroupButton } from "./add-group";
import { STATUS } from "./status";

export const metadata: Metadata = { title: "Livestock" };

export default async function LivestockPage() {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const today = todayIn(farm.timezone);
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 29 * 86400000).toISOString().slice(0, 10);
  const [{ data: groups, error }, { data: tasks }, { data: people }, { data: daily }, { data: stats }, { data: schedule }] = await Promise.all([
    supabase.from("livestock_groups").select("id, name, kind, head_count, status, notes, feed_stage").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase
      .from("tasks")
      .select("id, title, due_at, assigned_to, herd:livestock_groups!inner(name)")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .is("done_at", null)
      .not("livestock_group_id", "is", null)
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(6),
    supabase.from("memberships").select("user_id, person:profiles!memberships_user_id_fkey(full_name)").eq("farm_id", farm.id),
    supabase.rpc("livestock_daily", { p_farm: farm.id, p_from: from, p_to: today }),
    supabase.rpc("livestock_group_stats", { p_farm: farm.id }),
    supabase.rpc("health_schedule", { p_farm: farm.id }),
  ]);
  if (error) throw new Error(error.message);
  const list = groups ?? [];
  const who = new Map((people ?? []).map((p) => [p.user_id, p.person?.full_name || "Staff"]));
  const stat = new Map((stats ?? []).map((x) => [x.group_id, x]));
  const days = daily ?? [];
  const total = list.reduce((t, g) => t + g.head_count, 0);
  const needAttention = list.filter((g) => g.status !== "healthy").length;
  const eggsToday = Number(days.at(-1)?.eggs ?? 0);
  const eggs7 = days.slice(-7).reduce((t, d) => t + Number(d.eggs), 0);
  const deaths7 = days.slice(-7).reduce((t, d) => t + Number(d.deaths), 0);
  const hasEggs = days.some((d) => Number(d.eggs) > 0);

  const taskDue = (iso: string | null): { text: string; tone: PillTone } => {
    if (!iso) return { text: "No date", tone: "mute" };
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: farm.timezone }).format(new Date(iso));
    const n = Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
    if (n < 0) return { text: "Overdue", tone: "bad" };
    if (n === 0) return { text: "Today", tone: "bad" };
    return { text: `In ${n} day${n === 1 ? "" : "s"}`, tone: n < 5 ? "warn" : "mute" };
  };

  // One "coming up" list: vaccines first (they matter most), then group tasks.
  const vaccineTone: Record<string, PillTone> = { overdue: "bad", due: "warn", soon: "mute" };
  const vaccineText: Record<string, string> = { overdue: "Overdue", due: "Due now", soon: "This week" };
  const upcoming = [
    ...(schedule ?? [])
      .filter((r) => r.status === "overdue" || r.status === "due" || r.status === "soon")
      .slice(0, 6)
      .map((r) => ({ key: `v${r.group_id}${r.step_id}`, title: r.title, sub: `Vaccine · ${r.group_name}`, pill: { text: vaccineText[r.status], tone: vaccineTone[r.status] } })),
    ...(tasks ?? []).map((t) => ({
      key: `t${t.id}`,
      title: t.title,
      sub: `Task · ${t.herd?.name}${t.assigned_to ? ` · ${who.get(t.assigned_to)}` : ""}`,
      pill: taskDue(t.due_at),
    })),
  ];

  // The one line of plain facts under each group's name.
  const facts = (id: string, notes: string | null, feedStage: string | null) => {
    const s = stat.get(id);
    const bits = [
      feedStage ? `Feed: ${feedStage}` : null,
      s && Number(s.eggs_today) ? `${Number(s.eggs_today).toLocaleString("en-NG")} eggs today` : null,
      s?.lay_rate_7d ? `${s.lay_rate_7d}% laying` : null,
      s && Number(s.deaths_7d) ? `${s.deaths_7d} died this week` : null,
      s?.last_weight_g ? `avg ${Number(s.last_weight_g).toLocaleString("en-NG")} g` : null,
    ].filter(Boolean);
    return bits.length ? bits.join(" · ") : notes;
  };

  return (
    <Screen>
      <PageHeader title="Livestock" subtitle="Your pens, houses and ponds.">
        <Button asChild size="lg" variant="outline">
          <Link href="/livestock/health">
            <Syringe /> Vaccination program
          </Link>
        </Button>
      </PageHeader>

      <StatRow>
        <Stat label="Animals" value={qty(total)} color="#4CB04A" note={`${list.length} group${list.length === 1 ? "" : "s"}`} />
        {hasEggs ? <Stat label="Eggs today" value={eggsToday.toLocaleString("en-NG")} color="#FFC954" note={`${eggs7.toLocaleString("en-NG")} in 7 days`} /> : null}
        <Stat label="Died this week" value={deaths7} color="#0D3B1E" />
        <Stat label="Need a look" value={needAttention} color="#D4503A" note={needAttention ? "Marked Watch or Needs attention" : "All healthy"} />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-8" title="Groups" aside={<AddGroupButton />}>
          {list.length ? (
            <ul>
              {list.map((g) => (
                <li key={g.id} className="border-b last:border-b-0">
                  <Link href={`/livestock/${g.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-lg px-1 py-3.5 hover:bg-canvas">
                    <b className="min-w-0 truncate text-[17px]">{g.name}</b>
                    <span className="text-right text-xl font-semibold tabular">{qty(g.head_count)}</span>
                    <span className="min-w-0 text-sm text-muted-foreground">
                      {g.kind}
                      {facts(g.id, g.notes, g.feed_stage) ? ` · ${facts(g.id, g.notes, g.feed_stage)}` : ""}
                    </span>
                    <span className="justify-self-end">
                      <Pill tone={STATUS[g.status].tone}>{STATUS[g.status].label}</Pill>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>No groups yet. Tap Add group to add your first pen, house or pond.</Empty>
          )}
        </Card>

        <Card className="lg:col-span-4" title="Coming up" aside={<Link href="/livestock/health" className="font-semibold text-forest underline underline-offset-4">Vaccines</Link>}>
          {upcoming.length ? (
            <ul className="grid gap-3.5">
              {upcoming.map((u) => (
                <li key={u.key} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    {u.title}
                    <small className="block text-muted-foreground">{u.sub}</small>
                  </span>
                  <Pill tone={u.pill.tone}>{u.pill.text}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing coming up. Vaccines and tasks for your animals show here.</Empty>
          )}
        </Card>

        {hasEggs ? (
          <Card className="lg:col-span-12" title="Eggs collected" aside="Last 30 days">
            <CountBars days={days.map((d) => d.day)} values={days.map((d) => Number(d.eggs))} label="Eggs collected per day, last 30 days" />
          </Card>
        ) : null}
      </div>
    </Screen>
  );
}
