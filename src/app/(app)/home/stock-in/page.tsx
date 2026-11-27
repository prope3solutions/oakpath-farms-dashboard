import type { Metadata } from "next";
import { isManager, requireFarm } from "@/lib/farm";
import { loadStockItems } from "../data";
import { StockForm } from "../stock-form";

export const metadata: Metadata = { title: "Add stock in" };

export default async function StockInPage() {
  const { farm, role } = await requireFarm();
  const items = await loadStockItems(farm.id);
  return <StockForm kind="in" items={items} canAddItems={isManager(role)} />;
}
