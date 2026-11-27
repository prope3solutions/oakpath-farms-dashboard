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
