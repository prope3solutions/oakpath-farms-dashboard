"use server";

import { revalidatePath } from "next/cache";
import { naira, withUnit } from "@/lib/money";
import { isManager, requireFarm } from "@/lib/farm";
import { zonedToUtc } from "@/lib/periods";
import { isFarmPhotoPath, type PhotoUpload, uploadPhoto } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import {
  adHocTaskSchema,
  doseSchema,
  expenseSchema,
  livestockDaySchema,
  medicineSchema,
  newItemSchema,
  newProductSchema,
  saleOrderSchema,
  stockBatchSchema,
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
// Stock in / out (one or several items at once)
// ---------------------------------------------------------------------------
export type BatchResult =
  | { ok: true; message: string; lines: string[] }
  | { ok: false; error: string };

export async function recordStockMovements(input: unknown): Promise<BatchResult> {
  const { farm } = await requireFarm();
  const parsed = stockBatchSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  const b = parsed.data;
  if (new Set(b.lines.map((l) => l.itemId)).size !== b.lines.length) return { ok: false, error: "Each item can only be picked once." };

  const supabase = await createClient();
  // Each line has its own id made on the phone. On a retry, lines already
  // saved are skipped (ignoreDuplicates), so nothing is ever saved twice.
  const { error } = await supabase.from("stock_movements").upsert(
    b.lines.map((l) => ({ id: l.id, farm_id: farm.id, item_id: l.itemId, kind: b.kind, quantity: l.quantity, note: b.note || null, ...(b.date ? { occurred_at: zonedToUtc(b.date, "12:00", farm.timezone) } : {}) })),
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) {
    const r = failed(error, "record stock");
    return { ok: false, error: r.ok ? "" : r.error };
  }

  const { data: levels } = await supabase.rpc("stock_levels", { p_farm: farm.id });
  refreshOverview();
  const lines = b.lines.map((l) => {
    const item = levels?.find((x) => x.item_id === l.itemId);
    const unit = item?.unit ?? "";
    return `${item?.name ?? "Item"}: ${b.kind === "in" ? "+" : "−"}${withUnit(l.quantity, unit)}${item ? `, ${withUnit(item.on_hand, unit)} in stock now` : ""}`;
  });
  const n = b.lines.length;
  return { ok: true, message: `${b.kind === "in" ? "Added" : "Took out"} ${n === 1 ? "1 item" : `${n} items`}`, lines };
}

// ---------------------------------------------------------------------------
// Sales (one order, one or several products) and expenses
// ---------------------------------------------------------------------------
export async function recordSaleOrder(input: unknown): Promise<BatchResult> {
  const { farm } = await requireFarm();
  const parsed = saleOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  const o = parsed.data;
  if (new Set(o.lines.map((l) => l.productId)).size !== o.lines.length) return { ok: false, error: "Each product can only be picked once." };
  const today = o.date || farmToday(farm.timezone);

  const supabase = await createClient();
  const { error } = await supabase.from("sales").upsert(
    o.lines.map((l) => ({
      id: l.id,
      order_id: o.id,
      farm_id: farm.id,
      product_id: l.productId,
      quantity: l.quantity,
      unit_price_kobo: l.unitPrice,
      amount_kobo: Math.round(l.quantity * l.unitPrice),
      customer_name: o.customer || null,
      status: o.payment === "paid" ? ("paid" as const) : ("pending" as const),
      sold_on: today,
      due_on: o.payment === "later" ? addDays(today, 7) : null,
    })),
    { onConflict: "id", ignoreDuplicates: true },
  );
  if (error) {
    const r = failed(error, "record sales");
    return { ok: false, error: r.ok ? "" : r.error };
  }
  refreshOverview();
  const total = o.lines.reduce((t, l) => t + Math.round(l.quantity * l.unitPrice), 0);
  return {
    ok: true,
    message: `Sale saved: ${naira(total)}`,
    lines: [`${o.lines.length === 1 ? "1 product" : `${o.lines.length} products`}${o.customer ? ` to ${o.customer}` : ""}`, o.payment === "later" ? "Marked as not paid yet." : "Marked as paid."],
  };
}

export async function recordExpense(input: unknown, photoPath?: string): Promise<SaveResult> {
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
    spent_on: e.date || farmToday(farm.timezone),
    note: e.note || null,
  });
  if (error && error.code !== DUPLICATE) return failed(error, "record expenses");
  await attachPhoto(farm.id, "expense", e.id, photoPath);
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
    done_at: parsed.data.date ? zonedToUtc(parsed.data.date, "12:00", farm.timezone) : new Date().toISOString(),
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

// ---------------------------------------------------------------------------
// Animals: a day's record (eggs, deaths, feed, weight)
// ---------------------------------------------------------------------------
export async function recordAnimalDay(input: unknown, photoPath?: string): Promise<BatchResult> {
  const { farm } = await requireFarm();
  const parsed = livestockDaySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  const r = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("record_livestock_day", {
    p_id: r.id,
    p_group: r.groupId,
    p_eggs: r.eggs ?? undefined,
    p_eggs_broken: r.eggsBroken ?? undefined,
    p_deaths: r.deaths ?? 0,
    p_feed_item: r.feedItemId || undefined,
    p_feed_quantity: r.feedItemId ? (r.feedQuantity ?? undefined) : undefined,
    p_avg_weight_g: r.avgWeight ?? undefined,
    p_note: r.note || undefined,
    p_feed_stage: r.feedStage || undefined,
    p_date: r.date || undefined,
  });
  if (error) {
    // Messages raised by the database for the person (e.g. too many deaths) are already plain.
    if (error.code === "22023") return { ok: false, error: error.message };
    const f = failed(error, "record animals");
    return { ok: false, error: f.ok ? "" : f.error };
  }
  await attachPhoto(farm.id, "livestock_record", r.id, photoPath);
  refreshOverview();
  revalidatePath("/livestock", "layout");
  const lines = [
    r.eggs !== null ? `${r.eggs.toLocaleString("en-NG")} eggs collected${r.eggsBroken ? `, ${r.eggsBroken} broken` : ""}` : null,
    r.deaths ? `${r.deaths} died` : null,
    r.feedItemId && r.feedQuantity ? `Feed: ${r.feedQuantity} taken from stock` : null,
    r.avgWeight ? `Average weight ${r.avgWeight} g` : null,
    photoPath ? "Photo added" : null,
  ].filter((x): x is string => Boolean(x));
  return { ok: true, message: "Animal record saved", lines: lines.length ? lines : ["Note saved."] };
}

// ---------------------------------------------------------------------------
// Vaccines and medicine: mark a scheduled dose as given
// ---------------------------------------------------------------------------
export async function giveDoseAction(input: unknown, photoPath?: string): Promise<SaveResult> {
  const { farm } = await requireFarm();
  const parsed = doseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  const d = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("give_dose", {
    p_id: d.id,
    p_group: d.groupId,
    p_step: d.stepId,
    p_item: d.itemId || undefined,
    p_quantity: d.itemId ? (d.quantity ?? undefined) : undefined,
    p_note: d.note || undefined,
    p_date: d.date || undefined,
  });
  if (error) {
    if (error.code === "22023") return { ok: false, error: error.message };
    return failed(error, "record doses");
  }
  await attachPhoto(farm.id, "health_dose", d.id, photoPath);
  refreshOverview();
  revalidatePath("/livestock", "layout");
  return { ok: true, message: "Marked as given" };
}

// ---------------------------------------------------------------------------
// Medicine: a one-off treatment that is not on any schedule
// ---------------------------------------------------------------------------
export async function giveMedicineAction(input: unknown, photoPath?: string): Promise<SaveResult> {
  const { farm } = await requireFarm();
  const parsed = medicineSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  const m = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("give_medicine", {
    p_id: m.id,
    p_group: m.groupId,
    p_title: m.title,
    p_reason: m.reason || undefined,
    p_item: m.itemId || undefined,
    p_quantity: m.itemId ? (m.quantity ?? undefined) : undefined,
    p_date: m.date || undefined,
    p_note: m.note || undefined,
  });
  if (error) {
    if (error.code === "22023") return { ok: false, error: error.message };
    return failed(error, "record medicine");
  }
  await attachPhoto(farm.id, "health_dose", m.id, photoPath);
  refreshOverview();
  revalidatePath("/medicine");
  revalidatePath("/livestock", "layout");
  return { ok: true, message: "Medicine saved" };
}

// ---------------------------------------------------------------------------
// Photos on records
// ---------------------------------------------------------------------------
export async function uploadPhotoAction(form: FormData): Promise<PhotoUpload> {
  const { farm } = await requireFarm();
  const file = form.get("photo");
  if (!(file instanceof File)) return { ok: false, error: "Choose a photo." };
  return uploadPhoto(file, farm.id);
}

type RecordType = "livestock_record" | "expense" | "health_dose";

/** Links an uploaded photo to the record it was taken for. Never fails the save. */
async function attachPhoto(farmId: string, recordType: RecordType, recordId: string, photoPath: string | undefined) {
  if (!photoPath || !isFarmPhotoPath(photoPath, farmId)) return;
  const supabase = await createClient();
  const { error } = await supabase.from("attachments").insert({ farm_id: farmId, record_type: recordType, record_id: recordId, path: photoPath });
  if (error) console.error("[photos] could not link photo:", error.message);
}
