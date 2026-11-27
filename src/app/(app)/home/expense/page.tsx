import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { ExpenseForm } from "./expense-form";

export const metadata: Metadata = { title: "Record expense" };

// Starting suggestions (from the mockup). Categories the farm has already
// used are added, so the list grows with how the farm actually works.
const STARTERS = ["Feed", "Labour", "Seed and agrochemicals", "Fuel and power", "Vet and health", "Transport"];

export default async function ExpensePage() {
  const { farm } = await requireFarm();
  const supabase = await createClient();
  // Workers only see their own entries (RLS), so this adds their own past categories.
  const { data } = await supabase
    .from("expenses")
    .select("category")
    .eq("farm_id", farm.id)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  const seen = new Set(STARTERS.map((c) => c.toLowerCase()));
  const extra: string[] = [];
  for (const { category } of data ?? []) {
    if (!seen.has(category.toLowerCase())) {
      seen.add(category.toLowerCase());
      extra.push(category);
    }
  }
  return <ExpenseForm categories={[...STARTERS, ...extra.slice(0, 6)]} />;
}
