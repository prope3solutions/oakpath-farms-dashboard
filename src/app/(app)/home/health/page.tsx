import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { loadStockItems } from "../data";
import { type Dose, HealthList } from "./health-list";

export const metadata: Metadata = { title: "Vaccines and medicine" };

export default async function HealthPage() {
  const { farm, role } = await requireFarm();
  const supabase = await createClient();
  const [{ data }, items] = await Promise.all([supabase.rpc("health_schedule", { p_farm: farm.id }), loadStockItems(farm.id)]);
  const order = { overdue: 0, due: 1, soon: 2 } as Record<string, number>;
  const doses: Dose[] = (data ?? [])
    .filter((r) => r.status in order)
    .sort((a, b) => order[a.status] - order[b.status] || a.due_from.localeCompare(b.due_from))
    .map((r) => ({
      groupId: r.group_id,
      groupName: r.group_name,
      stepId: r.step_id,
      title: r.title,
      route: r.route,
      remark: r.remark,
      itemId: r.item_id,
      dueFrom: r.due_from,
      dueTo: r.due_to,
      status: r.status as Dose["status"],
      kind: r.kind as Dose["kind"],
    }));
  return <HealthList doses={doses} items={items} hasSchedule={(data ?? []).length > 0} today={todayIn(farm.timezone)} maxBack={role === "worker" ? 7 : 400} />;
}
