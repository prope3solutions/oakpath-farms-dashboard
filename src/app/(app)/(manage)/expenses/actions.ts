"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";

/** Undo an expense recorded by mistake (kept in the audit log). */
export async function voidExpenseAction(expenseId: string): Promise<Result> {
  await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { error } = await supabase.from("expenses").update({ deleted_at: new Date().toISOString() }).eq("id", expenseId);
  if (error) return { ok: false, error: "Could not undo the expense." };
  revalidatePath("/expenses");
  revalidatePath("/overview");
  return { ok: true };
}
