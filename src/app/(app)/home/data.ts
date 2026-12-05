import { createClient } from "@/lib/supabase/server";
import type { StockItem } from "./stock-form";

/** Items with stock on hand (from the ledger), for the item picker. */
export async function loadStockItems(farmId: string): Promise<StockItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("stock_levels", { p_farm: farmId });
  if (error) throw new Error(`Could not load items: ${error.message}`);
  return (data ?? []).map((r) => ({
    id: r.item_id,
    name: r.name,
    unit: r.unit,
    onHand: Number(r.on_hand),
    isLow: r.is_low,
  }));
}

export async function loadProducts(farmId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select("id, name, unit, unit_price_kobo")
    .eq("farm_id", farmId)
    .is("deleted_at", null)
    .order("name");
  if (error) throw new Error(`Could not load products: ${error.message}`);
  return (data ?? []).map((p) => ({ id: p.id, name: p.name, unit: p.unit, priceKobo: p.unit_price_kobo }));
}

// Starting suggestions (from the mockup). Categories the farm has already
// used are added, so the list grows with how the farm actually works.
const EXPENSE_STARTERS = ["Feed", "Labour", "Seed and agrochemicals", "Fuel and power", "Vet and health", "Transport"];

/** Quick-pick categories for the expense form. Workers only see their own past entries (RLS). */
export async function loadExpenseCategories(farmId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("expenses")
    .select("category")
    .eq("farm_id", farmId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false })
    .limit(200);
  const seen = new Set(EXPENSE_STARTERS.map((c) => c.toLowerCase()));
  const extra: string[] = [];
  for (const { category } of data ?? []) {
    if (!seen.has(category.toLowerCase())) {
      seen.add(category.toLowerCase());
      extra.push(category);
    }
  }
  return [...EXPENSE_STARTERS, ...extra.slice(0, 6)];
}

export type AnimalGroup = { id: string; name: string; kind: string; headCount: number; feedStage: string };

/** Pens, houses, ponds and batches staff can record for. */
export async function loadAnimalGroups(farmId: string): Promise<AnimalGroup[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("livestock_groups")
    .select("id, name, kind, head_count, feed_stage")
    .eq("farm_id", farmId)
    .is("deleted_at", null)
    .order("name");
  if (error) throw new Error(`Could not load animals: ${error.message}`);
  return (data ?? []).map((g) => ({ id: g.id, name: g.name, kind: g.kind, headCount: g.head_count, feedStage: g.feed_stage ?? "" }));
}
