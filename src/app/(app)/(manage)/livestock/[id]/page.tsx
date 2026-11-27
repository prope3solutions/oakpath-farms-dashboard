import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/manage/action-button";
import { BackLink, Card, Empty, Pill, Screen } from "@/components/manage/ui";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { archiveGroupAction } from "../actions";
import { GroupForm } from "../forms";
import { STATUS } from "../status";

export const metadata: Metadata = { title: "Livestock group" };
const UUID = /^[0-9a-f-]{36}$/i;

export default async function GroupPage({ params }: PageProps<"/livestock/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const [{ data: g }, { data: tasks }, { data: changes }] = await Promise.all([
    supabase.from("livestock_groups").select("id, name, kind, head_count, status, notes, deleted_at").eq("id", id).eq("farm_id", farm.id).maybeSingle(),
    supabase.from("tasks").select("id, title, due_at, done_at").eq("livestock_group_id", id).eq("farm_id", farm.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(20),
    // Head count history comes straight from the audit log.
    supabase.from("audit_log").select("id, created_at, old_data, new_data").eq("table_name", "livestock_groups").eq("row_id", id).order("created_at", { ascending: false }).limit(20),
  ]);
  if (!g || g.deleted_at) notFound();
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone });
  const counts = (changes ?? [])
    .map((c) => ({ id: c.id, at: c.created_at, from: (c.old_data as { head_count?: number } | null)?.head_count, to: (c.new_data as { head_count?: number } | null)?.head_count }))
    .filter((c) => c.from !== undefined && c.to !== undefined && c.from !== c.to);

  return (
    <Screen>
      <BackLink href="/livestock">Livestock</BackLink>
      <div className="mt-1 mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">{g.name}</h1>
        <Pill tone={STATUS[g.status].tone}>{STATUS[g.status].label}</Pill>
      </div>
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <div className="grid gap-[18px] lg:col-span-6">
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
