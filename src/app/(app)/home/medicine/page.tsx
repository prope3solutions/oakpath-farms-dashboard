import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";
import { loadAnimalGroups, loadStockItems } from "../data";
import { MedicineForm } from "./medicine-form";

export const metadata: Metadata = { title: "Medicine" };

export default async function MedicinePage() {
  const { farm, role } = await requireFarm();
  const [groups, items] = await Promise.all([loadAnimalGroups(farm.id), loadStockItems(farm.id)]);
  return <MedicineForm groups={groups} items={items} today={todayIn(farm.timezone)} maxBack={role === "worker" ? 7 : 400} />;
}
