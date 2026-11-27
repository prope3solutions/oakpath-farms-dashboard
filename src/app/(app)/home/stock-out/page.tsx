import type { Metadata } from "next";
import { isManager, requireFarm } from "@/lib/farm";
import { loadStockItems } from "../data";
import { StockForm } from "../stock-form";

export const metadata: Metadata = { title: "Take stock out" };

export default async function StockOutPage() {
  const { farm, role } = await requireFarm();
  const items = await loadStockItems(farm.id);
  return <StockForm kind="out" items={items} canAddItems={isManager(role)} />;
}
