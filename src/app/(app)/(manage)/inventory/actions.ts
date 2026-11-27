"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { withUnit } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { newItemSchema, stockCountSchema } from "@/lib/validation";

// Owner / manager actions for the Inventory screen. RLS enforces the role
// too; requireFarm just gives a friendly redirect.

const manager = () => requireFarm({ roles: ["owner", "manager"] });
const done = (message?: string): Result => {
  revalidatePath("/inventory", "layout");
  revalidatePath("/overview");
  return { ok: true, message };
};

export async function createItemAction(input: unknown): Promise<Result> {
  const { farm } = await manager();
  const parsed = newItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the item's name and unit." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .insert({ farm_id: farm.id, name: parsed.data.name, unit: parsed.data.unit, reorder_level: parsed.data.reorderLevel });
  if (error) return { ok: false, error: error.code === "23505" ? "There is already an item with that name." : "Could not add the item." };
  return done(`${parsed.data.name} added.`);
}

export async function updateItemAction(itemId: string, input: unknown): Promise<Result> {
  await manager();
  const parsed = newItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the item's name and unit." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("inventory_items")
    .update({ name: parsed.data.name, unit: parsed.data.unit, reorder_level: parsed.data.reorderLevel })
    .eq("id", itemId);
  if (error) return { ok: false, error: error.code === "23505" ? "There is already an item with that name." : "Could not save." };
  return done("Saved.");
}

/**
 * Stock count: the person counts what is really there; the difference from
 * the ledger is recorded as an 'adjust' movement (never an overwrite).
 */
export async function recordCountAction(itemId: string, input: unknown): Promise<Result> {
  const { farm } = await manager();
  const parsed = stockCountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter how many you counted." };
  const supabase = await createClient();
  const { data: levels } = await supabase.rpc("stock_levels", { p_farm: farm.id });
  const item = levels?.find((l) => l.item_id === itemId);
  if (!item) return { ok: false, error: "Item not found." };
  const diff = Math.round((parsed.data.counted - Number(item.on_hand)) * 1000) / 1000;
  if (diff === 0) return { ok: true, message: "The count matches the records. Nothing to change." };
  const { error } = await supabase.from("stock_movements").insert({
    farm_id: farm.id,
    item_id: itemId,
    kind: "adjust",
    quantity: diff,
    note: parsed.data.note || `Stock count: ${withUnit(parsed.data.counted, item.unit)}`,
  });
  if (error) return { ok: false, error: "Could not save the count." };
  return done(`Count saved. Records corrected by ${diff > 0 ? "+" : ""}${withUnit(diff, item.unit)}.`);
}

/** Undo a wrong entry: it stays in the audit log but no longer counts. */
export async function voidMovementAction(movementId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.from("stock_movements").update({ deleted_at: new Date().toISOString() }).eq("id", movementId);
  if (error) return { ok: false, error: "Could not undo this entry." };
  return done("Entry undone.");
}

export async function archiveItemAction(itemId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.from("inventory_items").update({ deleted_at: new Date().toISOString() }).eq("id", itemId);
  if (error) return { ok: false, error: "Could not remove the item." };
  done();
  redirect("/inventory");
}
