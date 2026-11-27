import { ManagerShell } from "@/components/manager-shell";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";

// Owner and manager screens. Workers are sent to their own home.
export default async function ManageLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { data } = await supabase.rpc("nav_counts", { p_farm: ctx.farm.id });
  const counts = data?.[0] ?? { fields_attention: 0, low_stock: 0, overdue_sales: 0, open_tasks: 0 };
  return (
    <ManagerShell ctx={ctx} counts={counts}>
      {children}
    </ManagerShell>
  );
}
