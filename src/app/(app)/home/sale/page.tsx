import type { Metadata } from "next";
import { isManager, requireFarm } from "@/lib/farm";
import { loadProducts } from "../data";
import { SaleForm } from "./sale-form";

export const metadata: Metadata = { title: "Record sale" };

export default async function SalePage() {
  const { farm, role } = await requireFarm();
  const products = await loadProducts(farm.id);
  return <SaleForm products={products} canAddProducts={isManager(role)} />;
}
