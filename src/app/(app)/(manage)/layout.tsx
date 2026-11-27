import { ManagerShell } from "@/components/manager-shell";
import { requireFarm } from "@/lib/farm";

// Owner and manager screens. Workers are sent to their own home.
export default async function ManageLayout({ children }: LayoutProps<"/">) {
  const ctx = await requireFarm({ roles: ["owner", "manager"] });
  return <ManagerShell ctx={ctx}>{children}</ManagerShell>;
}
