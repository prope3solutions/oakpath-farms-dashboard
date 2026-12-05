import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CountBars } from "@/components/charts/count-bars";
import { ActionButton } from "@/components/manage/action-button";
import { BackLink, Card, Empty, Pill, Screen } from "@/components/manage/ui";
import { PhotoThumb } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";
import { loadPhotos } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import { archiveGroupAction, voidRecordAction } from "../actions";
import { GroupForm } from "../forms";
import { STATUS } from "../status";

export const metadata: Metadata = { title: "Livestock group" };
const UUID = /^[0-9a-f-]{36}$/i;
const PAGE_SIZE = 20;

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** First and last day (YYYY-MM-DD) of a YYYY-MM month. */
function monthBounds(m: string) {
  const [y, mo] = m.split("-").map(Number);
  const last = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return { from: `${m}-01`, to: `${m}-${String(last).padStart(2, "0")}` };
}

export default async function GroupPage({ params, searchParams }: PageProps<"/livestock/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const sp = await searchParams;
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });

  // Filters for the daily records: one day wins over a month.
  const date = typeof sp.date === "string" && DAY.test(sp.date) ? sp.date : "";
  const month = !date && typeof sp.month === "string" && MONTH.test(sp.month) ? sp.month : "";
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);
  const range = date ? { from: date, to: date } : month ? monthBounds(month) : null;

  const today = todayIn(farm.timezone);
  const chartFrom = new Date(Date.parse(`${today}T00:00:00Z`) - 29 * 86400000).toISOString().slice(0, 10);

  const supabase = await createClient();
  let recordsQuery = supabase
    .from("livestock_records")
    .select("id, recorded_on, eggs, eggs_broken, deaths, feed_quantity, feed_stage, avg_weight_g, note, created_at, deleted_at, feed:inventory_items(name, unit), person:profiles!livestock_records_created_by_fkey(full_name)", { count: "exact" })
    .eq("group_id", id)
    .eq("farm_id", farm.id);
  if (range) recordsQuery = recordsQuery.gte("recorded_on", range.from).lte("recorded_on", range.to);
  recordsQuery = recordsQuery
    .order("recorded_on", { ascending: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);

  const [{ data: g }, { data: tasks }, { data: changes }, { data: records, count }, { data: chartRows }] = await Promise.all([
    supabase.from("livestock_groups").select("id, name, kind, head_count, status, notes, feed_stage, deleted_at").eq("id", id).eq("farm_id", farm.id).maybeSingle(),
    supabase.from("tasks").select("id, title, due_at, done_at").eq("livestock_group_id", id).eq("farm_id", farm.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(20),
    // Head count history comes straight from the audit log.
    supabase.from("audit_log").select("id, created_at, old_data, new_data").eq("table_name", "livestock_groups").eq("row_id", id).order("created_at", { ascending: false }).limit(20),
    recordsQuery,
    supabase.from("livestock_records").select("recorded_on, eggs").eq("group_id", id).eq("farm_id", farm.id).is("deleted_at", null).not("eggs", "is", null).gte("recorded_on", chartFrom),
  ]);
  if (!g || g.deleted_at) notFound();

  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone });
  const counts = (changes ?? [])
    .map((c) => ({ id: c.id, at: c.created_at, from: (c.old_data as { head_count?: number } | null)?.head_count, to: (c.new_data as { head_count?: number } | null)?.head_count }))
    .filter((c) => c.from !== undefined && c.to !== undefined && c.from !== c.to);

  // Eggs per day for the last 30 days.
  const days = Array.from({ length: 30 }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) - (29 - i) * 86400000).toISOString().slice(0, 10));
  const eggValues = days.map((d) => (chartRows ?? []).filter((r) => r.recorded_on === d).reduce((t, r) => t + (r.eggs ?? 0), 0));
  const hasEggs = eggValues.some((v) => v > 0);

  const total = count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const first = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(total, page * PAGE_SIZE);
  const photos = await loadPhotos(farm.id, "livestock_record", (records ?? []).map((r) => r.id));

  const link = (p: number) => {
    const u = new URLSearchParams();
    if (date) u.set("date", date);
    else if (month) u.set("month", month);
    if (p > 1) u.set("page", String(p));
    const q = u.toString();
    return q ? `/livestock/${id}?${q}` : `/livestock/${id}`;
  };
  const filtered = Boolean(range);
  const filterLabel = date ? fmt(`${date}T12:00:00Z`) : month ? new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : "";

  return (
    <Screen>
      <BackLink href="/livestock">Livestock</BackLink>
      <div className="mt-1 mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">{g.name}</h1>
        <Pill tone={STATUS[g.status].tone}>{STATUS[g.status].label}</Pill>
      </div>
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <div className="grid min-w-0 gap-[18px] lg:col-span-7">
          {hasEggs ? (
            <Card title="Eggs collected" aside="Last 30 days">
              <CountBars days={days} values={eggValues} label={`Eggs collected per day in ${g.name}`} />
            </Card>
          ) : null}

          <Card title="Daily records" aside={total ? `${first}–${last} of ${total}${filtered ? ` · ${filterLabel}` : ""}` : "From staff"}>
            {/* Filter by one day or a whole month. Plain form: works without scripting. */}
            <form method="get" className="mb-4 flex flex-wrap items-end gap-3 rounded-xl bg-canvas p-3">
              <label className="grid gap-1 text-sm font-semibold">
                Month
                <input type="month" name="month" defaultValue={month} className="h-10 rounded-lg border border-input bg-white px-3 text-[15px] font-normal" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                One day
                <input type="date" name="date" defaultValue={date} className="h-10 rounded-lg border border-input bg-white px-3 text-[15px] font-normal" />
              </label>
              <Button type="submit" size="lg">
                Filter
              </Button>
              {filtered ? (
                <Link href={`/livestock/${id}`} className="inline-flex h-10 items-center rounded-lg px-3 text-[15px] font-semibold text-forest underline underline-offset-4">
                  Clear
                </Link>
              ) : null}
            </form>

            {records && records.length ? (
              <ul>
                {records.map((r) => {
                  const bits = [
                    r.eggs !== null ? `${r.eggs.toLocaleString("en-NG")} eggs${r.eggs_broken ? ` (${r.eggs_broken} broken)` : ""}` : null,
                    r.deaths ? `${r.deaths} died` : null,
                    r.feed_quantity ? `${Number(r.feed_quantity)} ${r.feed?.unit ?? ""} ${r.feed?.name ?? "feed"}${r.feed_stage ? ` (${r.feed_stage})` : ""}` : r.feed_stage ? `Fed ${r.feed_stage}` : null,
                    r.avg_weight_g ? `avg ${Number(r.avg_weight_g).toLocaleString("en-NG")} g` : null,
                    r.note,
                  ].filter(Boolean);
                  return (
                    <li key={r.id} className="flex items-start justify-between gap-3 border-b py-2.5 last:border-b-0">
                      <span className={r.deleted_at ? "text-muted-foreground line-through" : ""}>
                        {bits.join(" · ") || "Checked, nothing to report"}
                        <small className="block text-muted-foreground">
                          {fmt(`${r.recorded_on}T12:00:00Z`)} · {r.person?.full_name || "Staff"}
                          {new Intl.DateTimeFormat("en-CA", { timeZone: farm.timezone }).format(new Date(r.created_at)) !== r.recorded_on ? ` · typed in on ${fmt(r.created_at)}` : ""}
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
              <Empty>{filtered ? `No records for ${filterLabel}.` : "No records yet. Staff add them with Record animals."}</Empty>
            )}

            {pages > 1 ? (
              <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
                {page > 1 ? (
                  <Link href={link(page - 1)} className="inline-flex h-10 items-center rounded-full border bg-white px-5 font-semibold text-forest hover:bg-canvas">
                    Newer
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-sm text-muted-foreground">
                  Page {page} of {pages}
                </span>
                {page < pages ? (
                  <Link href={link(page + 1)} className="inline-flex h-10 items-center rounded-full border bg-white px-5 font-semibold text-forest hover:bg-canvas">
                    Older
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </Card>
        </div>

        <div className="grid min-w-0 gap-[18px] lg:col-span-5">
          <Card title="Edit group">
            <GroupForm group={{ id: g.id, name: g.name, kind: g.kind, headCount: String(g.head_count), status: g.status, notes: g.notes ?? "", feedStage: g.feed_stage ?? "" }} />
            <div className="mt-6 border-t pt-4">
              <ActionButton action={archiveGroupAction.bind(null, g.id)} confirm={`Remove ${g.name}? Its history is kept.`} variant="destructive" size="default">
                Remove group
              </ActionButton>
            </div>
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
      </div>
    </Screen>
  );
}
