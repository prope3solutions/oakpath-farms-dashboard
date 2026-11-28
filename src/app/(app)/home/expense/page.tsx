import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { loadExpenseCategories } from "../data";
import { ExpenseForm } from "./expense-form";

export const metadata: Metadata = { title: "Record expense" };

export default async function ExpensePage() {
  const { farm } = await requireFarm();
  return <ExpenseForm categories={await loadExpenseCategories(farm.id)} />;
}
