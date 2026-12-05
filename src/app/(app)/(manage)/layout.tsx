import { ManagerShell } from "@/components/manager-shell";
import { requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";

// Owner and manager screens. Workers are sent to their own home.
export default async function ManageLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const [{ data }, { data: payroll }, { data: leases }, { data: health }] = await Promise.all([
    supabase.rpc("nav_counts", { p_farm: ctx.farm.id }),
    supabase.rpc("payroll_month", { p_farm: ctx.farm.id, p_month: `${todayIn(ctx.farm.timezone).slice(0, 7)}-01` }),
    supabase.rpc("lease_status", { p_farm: ctx.farm.id }),
    supabase.rpc("health_schedule", { p_farm: ctx.farm.id }),
  ]);
  const dueHealth = (health ?? []).filter((r) => r.status === "overdue" || r.status === "due");
  const counts = {
    ...(data?.[0] ?? { fields_attention: 0, low_stock: 0, overdue_sales: 0, open_tasks: 0 }),
    salaries_due: (payroll ?? []).filter((r) => r.status === "overdue" || r.status === "due").length,
    vaccines_due: dueHealth.filter((r) => r.kind === "vaccine").length,
    medicine_due: dueHealth.filter((r) => r.kind !== "vaccine").length,
    rent_due: (leases ?? []).filter((r) => r.status === "overdue" || r.status === "due").length,
  };
  return (
    <ManagerShell ctx={ctx} counts={counts}>
      {children}
    </ManagerShell>
  );
}
