import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/manage/action-button";
import { BackLink, Card, Empty, Pill, Screen } from "@/components/manage/ui";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { CountBars } from "@/components/charts/count-bars";
import { PhotoThumb } from "@/components/photo-picker";
import { loadPhotos } from "@/lib/photos";
import { todayIn } from "@/lib/periods";
import { archiveGroupAction, voidRecordAction } from "../actions";
import { GroupForm } from "../forms";
import { STATUS } from "../status";

export const metadata: Metadata = { title: "Livestock group" };
const UUID = /^[0-9a-f-]{36}$/i;

export default async function GroupPage({ params }: PageProps<"/livestock/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const [{ data: g }, { data: tasks }, { data: changes }, { data: records }] = await Promise.all([
    supabase.from("livestock_groups").select("id, name, kind, head_count, status, notes, deleted_at").eq("id", id).eq("farm_id", farm.id).maybeSingle(),
    supabase.from("tasks").select("id, title, due_at, done_at").eq("livestock_group_id", id).eq("farm_id", farm.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(20),
    // Head count history comes straight from the audit log.
    supabase.from("audit_log").select("id, created_at, old_data, new_data").eq("table_name", "livestock_groups").eq("row_id", id).order("created_at", { ascending: false }).limit(20),
    supabase
      .from("livestock_records")
      .select("id, recorded_on, eggs, eggs_broken, deaths, feed_quantity, avg_weight_g, note, created_at, deleted_at, feed:inventory_items(name, unit), person:profiles!livestock_records_created_by_fkey(full_name)")
      .eq("group_id", id)
      .eq("farm_id", farm.id)
      .order("recorded_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60),
  ]);
  if (!g || g.deleted_at) notFound();
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone });
  const counts = (changes ?? [])
    .map((c) => ({ id: c.id, at: c.created_at, from: (c.old_data as { head_count?: number } | null)?.head_count, to: (c.new_data as { head_count?: number } | null)?.head_count }))
    .filter((c) => c.from !== undefined && c.to !== undefined && c.from !== c.to);

  // Eggs per day for the last 30 days, from this group's records.
  const today = todayIn(farm.timezone);
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) - (29 - i) * 86400000).toISOString().slice(0, 10));
  const live = (records ?? []).filter((r) => !r.deleted_at);
  const eggsOn = (d: string) => live.filter((r) => r.recorded_on === d).reduce((t, r) => t + (r.eggs ?? 0), 0);
  const eggValues = days.map(eggsOn);
  const hasEggs = eggValues.some((v) => v > 0);
  const photos = await loadPhotos(farm.id, "livestock_record", (records ?? []).slice(0, 20).map((r) => r.id));

  return (
    <Screen>
      <BackLink href="/livestock">Livestock</BackLink>
      <div className="mt-1 mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">{g.name}</h1>
        <Pill tone={STATUS[g.status].tone}>{STATUS[g.status].label}</Pill>
      </div>
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <div className="grid gap-[18px] lg:col-span-6">
          {hasEggs ? (
            <Card title="Eggs collected" aside="Last 30 days">
              <CountBars days={days} values={eggValues} label={`Eggs collected per day in ${g.name}`} />
            </Card>
          ) : null}
          <Card title="Daily records" aside="From staff">
            {records && records.length ? (
              <ul>
                {records.slice(0, 20).map((r) => {
                  const bits = [
                    r.eggs !== null ? `${r.eggs.toLocaleString("en-NG")} eggs${r.eggs_broken ? ` (${r.eggs_broken} broken)` : ""}` : null,
                    r.deaths ? `${r.deaths} died` : null,
                    r.feed_quantity ? `${Number(r.feed_quantity)} ${r.feed?.unit ?? ""} ${r.feed?.name ?? "feed"}` : null,
                    r.avg_weight_g ? `avg ${Number(r.avg_weight_g).toLocaleString("en-NG")} g` : null,
                    r.note,
                  ].filter(Boolean);
                  return (
                    <li key={r.id} className="flex items-start justify-between gap-3 border-b py-2.5 last:border-b-0">
                      <span className={r.deleted_at ? "text-muted-foreground line-through" : ""}>
                        {bits.join(" · ")}
                        <small className="block text-muted-foreground">
                          {fmt(`${r.recorded_on}T12:00:00Z`)} · {r.person?.full_name || "Staff"}
                        </small>
                      </span>
                      {photos.get(r.id) ? <PhotoThumb url={photos.get(r.id) as string} /> : null}
                      {r.deleted_at ? null : (
                        <ActionButton action={voidRecordAction.bind(null, r.id)} confirm="Undo this record? Deaths go back on the count and feed goes back in stock." variant="ghost">
                          Undo
                        </ActionButton>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>No records yet. Staff add them with Record animals.</Empty>
            )}
          </Card>
          <Card title="Count changes">
            {counts.length ? (
              <ul>
                {counts.map((c) => (
                  <li key={c.id} className="flex justify-between gap-3 border-b py-2.5 last:border-b-0">
                    <span className="tabular">
                      {c.from} → <b>{c.to}</b> ({(c.to ?? 0) - (c.from ?? 0) > 0 ? "+" : ""}
                      {(c.to ?? 0) - (c.from ?? 0)})
                    </span>
                    <span className="text-sm text-muted-foreground">{fmt(c.at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No count changes yet. Edit the count when animals are born, die, are sold or bought.</Empty>
            )}
          </Card>
          <Card title="Tasks for this group">
            {tasks && tasks.length ? (
              <ul>
                {tasks.map((t) => (
                  <li key={t.id} className="flex justify-between gap-3 border-b py-2.5 last:border-b-0">
                    <span className={t.done_at ? "text-muted-foreground line-through" : ""}>{t.title}</span>
                    <span className="shrink-0 text-sm text-muted-foreground">{t.done_at ? `Done ${fmt(t.done_at)}` : t.due_at ? fmt(t.due_at) : ""}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No tasks for this group.</Empty>
            )}
          </Card>
        </div>
        <Card className="lg:col-span-6" title="Edit group">
          <GroupForm group={{ id: g.id, name: g.name, kind: g.kind, headCount: String(g.head_count), status: g.status, notes: g.notes ?? "" }} />
          <div className="mt-6 border-t pt-4">
            <ActionButton action={archiveGroupAction.bind(null, g.id)} confirm={`Remove ${g.name}? Its history is kept.`} variant="destructive" size="default">
              Remove group
            </ActionButton>
          </div>
        </Card>
      </div>
    </Screen>
  );
}
