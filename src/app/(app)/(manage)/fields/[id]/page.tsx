import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/manage/action-button";
import { BackLink, Card, Empty, Pill, Screen } from "@/components/manage/ui";
import { requireFarm } from "@/lib/farm";
import { qty } from "@/lib/money";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { archiveFieldAction } from "../actions";
import { FieldForm, WorkLogForm } from "../forms";
import { growth, STAGE } from "../stage";

export const metadata: Metadata = { title: "Field" };
const UUID = /^[0-9a-f-]{36}$/i;

export default async function FieldPage({ params }: PageProps<"/fields/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const [{ data: f }, { data: tasks }, { data: people }] = await Promise.all([
    supabase.from("fields").select("id, name, crop, area_ha, stage, planted_on, harvest_on, issue, deleted_at").eq("id", id).eq("farm_id", farm.id).maybeSingle(),
    supabase.from("tasks").select("id, title, done_at, done_by, due_at, assigned_to").eq("field_id", id).eq("farm_id", farm.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(40),
    supabase.from("memberships").select("user_id, person:profiles!memberships_user_id_fkey(full_name)").eq("farm_id", farm.id),
  ]);
  if (!f || f.deleted_at) notFound();
  const name = new Map((people ?? []).map((p) => [p.user_id, p.person?.full_name || "Staff"]));
  const st = STAGE[f.stage];
  const g = growth(f.planted_on, f.harvest_on, todayIn(farm.timezone));
  const done = (tasks ?? []).filter((t) => t.done_at);
  const open = (tasks ?? []).filter((t) => !t.done_at);
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone });

  return (
    <Screen>
      <BackLink href="/fields">Crops and fields</BackLink>
      <div className="mt-1 mb-5 flex flex-wrap items-center gap-3">
        <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">
          Field {f.name} · {f.crop || "Unplanted"}
        </h1>
        <Pill tone={st.tone}>{st.label}</Pill>
      </div>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <div className="grid gap-[18px] lg:col-span-7">
          <Card title="At a glance">
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              <div><dt className="text-sm text-muted-foreground">Size</dt><dd className="font-semibold">{f.area_ha !== null ? `${qty(Number(f.area_ha))} ha` : "–"}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Planted</dt><dd className="font-semibold">{f.planted_on ? fmt(f.planted_on) : "–"}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Harvest</dt><dd className="font-semibold">{f.harvest_on ? fmt(f.harvest_on) : "–"}</dd></div>
              <div><dt className="text-sm text-muted-foreground">Days left</dt><dd className="font-semibold">{g.daysLeft !== null && g.daysLeft >= 0 ? g.daysLeft : "–"}</dd></div>
            </dl>
            {g.pct !== null && f.stage !== "fallow" ? (
              <span className="mt-4 block h-[9px] overflow-hidden rounded-full bg-tint">
                <i className="block h-full rounded-full" style={{ width: `${g.pct}%`, background: st.color }} />
              </span>
            ) : null}
            {f.stage === "attention" && f.issue ? <p className="mt-4 rounded-xl bg-bad-bg px-3 py-2.5 font-medium text-bad">{f.issue}</p> : null}
          </Card>

          <Card title="Work log" aside="Newest first">
            <div className="mb-4">
              <WorkLogForm fieldId={f.id} />
            </div>
            {done.length ? (
              <ul>
                {done.map((t) => (
                  <li key={t.id} className="flex justify-between gap-3 border-b py-2.5 last:border-b-0">
                    <span>
                      {t.title}
                      <small className="block text-muted-foreground">{t.done_by ? name.get(t.done_by) : ""}</small>
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground">{t.done_at ? fmt(t.done_at) : ""}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No work logged on this field yet.</Empty>
            )}
            {open.length ? (
              <>
                <h3 className="mt-5 mb-1 text-lg">Still to do</h3>
                <ul>
                  {open.map((t) => (
                    <li key={t.id} className="flex justify-between gap-3 border-b py-2.5 last:border-b-0">
                      <span>{t.title}<small className="block text-muted-foreground">{t.assigned_to ? name.get(t.assigned_to) : "Anyone"}</small></span>
                      <span className="shrink-0 text-sm text-muted-foreground">{t.due_at ? fmt(t.due_at) : ""}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </Card>
        </div>

        <Card className="lg:col-span-5" title="Edit field">
          <FieldForm
            field={{
              id: f.id,
              name: f.name,
              crop: f.crop ?? "",
              area: f.area_ha !== null ? String(Number(f.area_ha)) : "",
              stage: f.stage,
              plantedOn: f.planted_on ?? "",
              harvestOn: f.harvest_on ?? "",
              issue: f.issue ?? "",
            }}
          />
          <div className="mt-6 border-t pt-4">
            <ActionButton action={archiveFieldAction.bind(null, f.id)} confirm={`Remove field ${f.name}? Its work log is kept.`} variant="destructive" size="default">
              Remove field
            </ActionButton>
          </div>
        </Card>
      </div>
    </Screen>
  );
}
