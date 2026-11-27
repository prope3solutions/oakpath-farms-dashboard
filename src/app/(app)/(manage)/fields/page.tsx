import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Chips, Empty, Pill, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { qty } from "@/lib/money";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { FieldForm } from "./forms";
import { growth, STAGE, type Stage } from "./stage";

export const metadata: Metadata = { title: "Crops and fields" };

const FILTERS = ["all", "growing", "ready", "fallow", "attention"] as const;

export default async function FieldsPage({ searchParams }: PageProps<"/fields">) {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const sp = await searchParams;
  const filter = (FILTERS as readonly string[]).includes(String(sp.stage)) ? (sp.stage as (typeof FILTERS)[number]) : "all";
  const supabase = await createClient();
  const [{ data: fields, error }, { data: sum }] = await Promise.all([
    supabase.from("fields").select("id, name, crop, area_ha, stage, planted_on, harvest_on, issue").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase.rpc("field_summary", { p_farm: farm.id }),
  ]);
  if (error) throw new Error(error.message);
  const all = fields ?? [];
  const s = sum?.[0];
  const today = todayIn(farm.timezone);
  const shown = filter === "all" ? all : all.filter((f) => f.stage === filter);
  const count = (k: string) => (k === "all" ? all.length : all.filter((f) => f.stage === k).length);

  return (
    <Screen>
      <PageHeader title="Crops and fields" subtitle={`${all.length} fields. Select one to see details and log work.`} />

      <StatRow>
        <Stat label="Total area" value={`${qty(Number(s?.total_ha ?? 0))} ha`} color="#4CB04A" />
        <Stat label="Under crop" value={`${qty(Number(s?.under_crop_ha ?? 0))} ha`} color="#B0CB38" />
        <Stat label="Ready to harvest" value={`${qty(Number(s?.ready_ha ?? 0))} ha`} color="#FFC954" />
        <Stat label="Needs attention" value={`${s?.attention_count ?? 0} fields`} color="#D4503A" />
      </StatRow>

      <Chips
        label="Filter fields"
        items={FILTERS.map((k) => ({ href: k === "all" ? "/fields" : `/fields?stage=${k}`, text: k === "all" ? "All" : STAGE[k].label, count: count(k), current: k === filter }))}
      />

      {shown.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(252px,1fr))] gap-4">
          {shown.map((f) => {
            const st = STAGE[f.stage as Stage];
            const g = growth(f.planted_on, f.harvest_on, today);
            const when =
              f.stage === "fallow" ? "Resting" : f.stage === "ready" ? "Harvest now" : g.daysLeft === null ? "No harvest date" : g.daysLeft < 0 ? `${-g.daysLeft} days past harvest date` : `${g.daysLeft} days to harvest`;
            return (
              <li key={f.id}>
                <Link
                  href={`/fields/${f.id}`}
                  className="flex h-full flex-col gap-[11px] rounded-2xl border border-t-[6px] bg-white px-[18px] py-4 transition hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-16px_rgba(13,59,30,.45)]"
                  style={{ borderTopColor: st.color }}
                >
                  <span className="flex items-center justify-between gap-2">
                    <b>Field {f.name}</b>
                    <Pill tone={st.tone}>{st.label}</Pill>
                  </span>
                  <h3 className="text-[26px] leading-[1.05]">{f.crop || "Unplanted"}</h3>
                  <span className="flex justify-between gap-2 text-muted-foreground">
                    <span>{f.area_ha !== null ? `${qty(Number(f.area_ha))} ha` : "Size not set"}</span>
                    <span>{when}</span>
                  </span>
                  {f.stage !== "fallow" && g.pct !== null ? (
                    <span className="h-[9px] overflow-hidden rounded-full bg-tint">
                      <i className="block h-full rounded-full" style={{ width: `${f.stage === "ready" ? 100 : g.pct}%`, background: st.color }} />
                    </span>
                  ) : null}
                  {f.stage === "attention" && f.issue ? <span className="text-sm text-bad">{f.issue}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty>{all.length ? "No fields at this stage." : "No fields yet. Add your first field below."}</Empty>
      )}

      <details className="mt-[18px] rounded-2xl border bg-card px-5 py-4" open={all.length === 0}>
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
          <Plus className="size-5" /> Add a field
        </summary>
        <div className="mt-4 max-w-2xl">
          <FieldForm />
        </div>
      </details>
    </Screen>
  );
}
