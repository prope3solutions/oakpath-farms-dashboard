"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { naira } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { labourPaymentSchema, payrollPersonSchema, salaryPaymentSchema } from "@/lib/validation";

const manager = () => requireFarm({ roles: ["owner", "manager"] });
const UUID = /^[0-9a-f-]{36}$/i;
const refresh = () => {
  revalidatePath("/salaries");
  revalidatePath("/expenses");
  revalidatePath("/overview");
  revalidatePath("/", "layout"); // the menu badge
};

function toRow(input: unknown) {
  const parsed = payrollPersonSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." } as const;
  const p = parsed.data;
  return {
    row: {
      name: p.name,
      job_title: p.jobTitle || null,
      pay_type: p.payType,
      monthly_kobo: p.monthly,
      usual_kobo: p.usual,
      pay_day: Number(p.payDay),
      started_on: p.startedOn,
      user_id: p.userId || null,
    },
  } as const;
}

export async function addPersonAction(input: unknown): Promise<Result> {
  const { farm } = await manager();
  const r = toRow(input);
  if ("error" in r) return { ok: false, error: r.error ?? "Check the details." };
  const supabase = await createClient();
  const { error } = await supabase.from("payroll_people").insert({ ...r.row, farm_id: farm.id });
  if (error) return { ok: false, error: "Could not add the person." };
  refresh();
  return { ok: true, message: r.row.pay_type === "monthly" ? `${r.row.name} added at ${naira(r.row.monthly_kobo)} a month.` : `${r.row.name} added. Use Pay now each time they work.` };
}

export async function updatePersonAction(personId: string, input: unknown): Promise<Result> {
  await manager();
  if (!UUID.test(personId)) return { ok: false, error: "Not found." };
  const r = toRow(input);
  if ("error" in r) return { ok: false, error: r.error ?? "Check the details." };
  const supabase = await createClient();
  const { error } = await supabase.from("payroll_people").update(r.row).eq("id", personId);
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true, message: "Saved. New amounts apply to months not yet paid." };
}

/** Stop paying someone (they left). Past payments stay on record. */
export async function setActiveAction(personId: string, active: boolean): Promise<Result> {
  await manager();
  if (!UUID.test(personId)) return { ok: false, error: "Not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("payroll_people").update({ active }).eq("id", personId);
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true };
}

export async function paySalaryAction(input: unknown): Promise<Result> {
  await manager();
  const parsed = salaryPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the payment." };
  const p = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_salary", {
    p_id: p.id,
    p_person: p.personId,
    p_period: `${p.month}-01`,
    p_amount_kobo: p.amount,
    p_paid_on: p.paidOn,
    p_method: p.method,
    p_note: p.note || undefined,
  });
  if (error) return { ok: false, error: error.code === "22023" ? error.message : "Could not save the payment." };
  refresh();
  return { ok: true, message: "Marked paid. It is also in Expenses under Salaries." };
}

export async function undoPaymentAction(paymentId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_salary_payment", { p_id: paymentId });
  if (error) return { ok: false, error: "Could not undo it." };
  refresh();
  return { ok: true };
}

/** Pay a pay-as-you-go worker for work done. */
export async function payLabourAction(input: unknown): Promise<Result> {
  await manager();
  const parsed = labourPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the payment." };
  const p = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("pay_labour", {
    p_id: p.id,
    p_person: p.personId,
    p_amount_kobo: p.amount,
    p_paid_on: p.paidOn,
    p_method: p.method,
    p_for: p.forWhat || undefined,
    p_note: p.note || undefined,
  });
  if (error) return { ok: false, error: error.code === "22023" ? error.message : "Could not save the payment." };
  refresh();
  return { ok: true, message: "Saved. It is also in Expenses under Labour." };
}

export async function undoLabourAction(paymentId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_labour_payment", { p_id: paymentId });
  if (error) return { ok: false, error: "Could not undo it." };
  refresh();
  return { ok: true };
}
