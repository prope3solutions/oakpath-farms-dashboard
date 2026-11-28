import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { loadAnimalGroups, loadStockItems } from "../data";
import { AnimalForm } from "./animal-form";

export const metadata: Metadata = { title: "Record animals" };

export default async function AnimalsPage() {
  const { farm } = await requireFarm();
  const [groups, items] = await Promise.all([loadAnimalGroups(farm.id), loadStockItems(farm.id)]);
  return <AnimalForm groups={groups} items={items} />;
}
