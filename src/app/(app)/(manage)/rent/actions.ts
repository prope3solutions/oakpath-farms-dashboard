"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { leasePaymentSchema, leaseSchema } from "@/lib/validation";

const manager = () => requireFarm({ roles: ["owner", "manager"] });
const UUID = /^[0-9a-f-]{36}$/i;
const refresh = () => {
  revalidatePath("/rent");
  revalidatePath("/expenses");
  revalidatePath("/overview");
  revalidatePath("/", "layout"); // the menu badge
};

function toRow(input: unknown) {
  const parsed = leaseSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." } as const;
  const l = parsed.data;
  return {
    row: {
      name: l.name,
      landlord: l.landlord || null,
      landlord_phone: l.landlordPhone || null,
      amount_kobo: l.amount,
      frequency: l.frequency,
      starts_on: l.startsOn,
      ends_on: l.endsOn || null,
      note: l.note || null,
    },
  } as const;
}

export async function addLeaseAction(input: unknown): Promise<Result> {
  const { farm } = await manager();
  const r = toRow(input);
  if ("error" in r) return { ok: false, error: r.error ?? "Check the details." };
  const supabase = await createClient();
  const { error } = await supabase.from("leases").insert({ ...r.row, farm_id: farm.id });
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true, message: `${r.row.name} added.` };
}

export async function updateLeaseAction(leaseId: string, input: unknown): Promise<Result> {
  await manager();
  if (!UUID.test(leaseId)) return { ok: false, error: "Not found." };
  const r = toRow(input);
  if ("error" in r) return { ok: false, error: r.error ?? "Check the details." };
  const supabase = await createClient();
  const { error } = await supabase.from("leases").update(r.row).eq("id", leaseId);
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

/** Stop tracking a lease that has ended (past payments stay on record). */
export async function setLeaseActiveAction(leaseId: string, active: boolean): Promise<Result> {
  await manager();
  if (!UUID.test(leaseId)) return { ok: false, error: "Not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("leases").update({ active }).eq("id", leaseId);
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true };
}

export async function payLeaseAction(input: unknown): Promise<Result> {
  await manager();
  const parsed = leasePaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the payment." };
  const p = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_lease", {
    p_id: p.id,
    p_lease: p.leaseId,
    p_period: p.period,
    p_amount_kobo: p.amount,
    p_paid_on: p.paidOn,
    p_method: p.method,
    p_note: p.note || undefined,
  });
  if (error) return { ok: false, error: error.code === "22023" ? error.message : "Could not save the payment." };
  refresh();
  return { ok: true, message: "Marked paid. It is also in Expenses under Rent." };
}

export async function undoLeasePaymentAction(paymentId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_lease_payment", { p_id: paymentId });
  if (error) return { ok: false, error: "Could not undo it." };
  refresh();
  return { ok: true };
}
