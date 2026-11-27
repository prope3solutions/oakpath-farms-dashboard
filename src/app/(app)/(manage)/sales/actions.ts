"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";

const done = (): Result => {
  revalidatePath("/sales");
  revalidatePath("/overview");
  return { ok: true };
};

/** pending -> paid -> delivered. */
export async function setSaleStatusAction(saleId: string, status: "paid" | "delivered"): Promise<Result> {
  await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { error } = await supabase.from("sales").update({ status }).eq("id", saleId);
  if (error) return { ok: false, error: "Could not update the order." };
  return done();
}

/** Undo a sale recorded by mistake (kept in the audit log). */
export async function voidSaleAction(saleId: string): Promise<Result> {
  await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { error } = await supabase.from("sales").update({ deleted_at: new Date().toISOString() }).eq("id", saleId);
  if (error) return { ok: false, error: "Could not undo the sale." };
  return done();
}
