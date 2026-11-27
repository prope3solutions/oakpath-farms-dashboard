"use server";

import { revalidatePath } from "next/cache";
import { withUnit } from "@/lib/money";
import { isManager, requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import {
  adHocTaskSchema,
  expenseSchema,
  newItemSchema,
  newProductSchema,
  saleSchema,
  stockMovementSchema,
} from "@/lib/validation";

// Every action re-checks who is signed in and which farm they belong to, and
// writes as that user, so RLS has the final say on what is allowed.

export type SaveResult =
  | { ok: true; message: string; detail?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Today's date in the farm's own timezone (not the server's). */
function farmToday(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
}

function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const DUPLICATE = "23505";
const NOT_ALLOWED = "42501";

function failed(error: { code?: string } | null, what: string): SaveResult {
  if (error?.code === NOT_ALLOWED) return { ok: false, error: `You are not allowed to ${what}.` };
  return { ok: false, error: `Could not save. Check your connection and tap Save again.` };
}

function refreshOverview() {
  revalidatePath("/overview");
  revalidatePath("/home", "layout");
}

// ---------------------------------------------------------------------------
// Stock in / out
// ---------------------------------------------------------------------------
export async function recordStockMovement(input: unknown): Promise<SaveResult> {
  const { farm } = await requireFarm();
  const parsed = stockMovementSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields." };
  const m = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("stock_movements").insert({
    id: m.id,
    farm_id: farm.id,
    item_id: m.itemId,
    kind: m.kind,
    quantity: m.quantity,
    note: m.note || null,
  });
  // A duplicate id means this exact entry was already saved (a retry): fine.
  if (error && error.code !== DUPLICATE) return failed(error, "record stock");

  const { data: levels } = await supabase.rpc("stock_levels", { p_farm: farm.id });
  const item = levels?.find((l) => l.item_id === m.itemId);
  refreshOverview();

  const unit = item?.unit ?? "";
  const name = item?.name ?? "the item";
  return {
    ok: true,
    message: `${m.kind === "in" ? "Added" : "Took out"} ${withUnit(m.quantity, unit)} of ${name}`,
    detail: item ? `${withUnit(item.on_hand, unit)} in stock now.` : undefined,
  };
}

// ---------------------------------------------------------------------------
// Sales and expenses
// ---------------------------------------------------------------------------
export async function recordSale(input: unknown): Promise<SaveResult> {
  const { farm } = await requireFarm();
  const parsed = saleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields." };
  const s = parsed.data;
  const today = farmToday(farm.timezone);
  const amount = Math.round(s.quantity * s.unitPrice);

  const supabase = await createClient();
  const { error } = await supabase.from("sales").insert({
    id: s.id,
    farm_id: farm.id,
    product_id: s.productId,
    quantity: s.quantity,
    unit_price_kobo: s.unitPrice,
    amount_kobo: amount,
    customer_name: s.customer || null,
    status: s.payment === "paid" ? "paid" : "pending",
    sold_on: today,
    due_on: s.payment === "later" ? addDays(today, 7) : null,
  });
  if (error && error.code !== DUPLICATE) return failed(error, "record sales");
  refreshOverview();
  return { ok: true, message: "Sale saved", detail: s.payment === "later" ? "Marked as not paid yet." : "Marked as paid." };
}

export async function recordExpense(input: unknown): Promise<SaveResult> {
  const { farm } = await requireFarm();
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields." };
  const e = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.from("expenses").insert({
    id: e.id,
    farm_id: farm.id,
    category: e.category,
    description: e.description,
    amount_kobo: e.amount,
    spent_on: farmToday(farm.timezone),
    note: e.note || null,
  });
  if (error && error.code !== DUPLICATE) return failed(error, "record expenses");
  refreshOverview();
  return { ok: true, message: "Expense saved" };
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------
export async function completeTask(taskId: string): Promise<SaveResult> {
  const { user } = await requireFarm();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .update({ done_at: new Date().toISOString(), done_by: user.id })
    .eq("id", taskId)
    .is("done_at", null)
    .select("title");
  if (error) return failed(error, "complete this task");
  refreshOverview();
  if (!data?.length) return { ok: true, message: "Already done" };
  return { ok: true, message: "Task done", detail: data[0].title };
}

/** Work that was not on the list: logged as a task that is already done. */
export async function logAdHocTask(input: unknown): Promise<SaveResult> {
  const { farm, user } = await requireFarm();
  const parsed = adHocTaskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Say what you did." };
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    id: parsed.data.id,
    farm_id: farm.id,
    title: parsed.data.title,
    assigned_to: user.id,
    priority: "medium",
    done_at: new Date().toISOString(),
    done_by: user.id,
  });
  if (error && error.code !== DUPLICATE) return failed(error, "log tasks");
  refreshOverview();
  return { ok: true, message: "Task logged", detail: parsed.data.title };
}

// ---------------------------------------------------------------------------
// Owners and managers can add to the pick-lists from the same screens.
// ---------------------------------------------------------------------------
export type CreateResult = { ok: true; id: string } | { ok: false; error: string };

export async function createInventoryItem(input: unknown): Promise<CreateResult> {
  const { farm, role } = await requireFarm();
  if (!isManager(role)) return { ok: false, error: "Ask the owner or a manager to add new items." };
  const parsed = newItemSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the item's name and unit." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_items")
    .insert({ farm_id: farm.id, name: parsed.data.name, unit: parsed.data.unit, reorder_level: parsed.data.reorderLevel })
    .select("id")
    .single();
  if (error) {
    return { ok: false, error: error.code === DUPLICATE ? "There is already an item with that name." : "Could not add the item." };
  }
  revalidatePath("/home", "layout");
  return { ok: true, id: data.id };
}

export async function createProduct(input: unknown): Promise<CreateResult> {
  const { farm, role } = await requireFarm();
  if (!isManager(role)) return { ok: false, error: "Ask the owner or a manager to add new products." };
  const parsed = newProductSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the product's name, unit and price." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .insert({ farm_id: farm.id, name: parsed.data.name, unit: parsed.data.unit, unit_price_kobo: parsed.data.price })
    .select("id")
    .single();
  if (error) {
    return { ok: false, error: error.code === DUPLICATE ? "There is already a product with that name." : "Could not add the product." };
  }
  revalidatePath("/home", "layout");
  return { ok: true, id: data.id };
}
