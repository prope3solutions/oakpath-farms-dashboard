"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { livestockSchema } from "@/lib/validation";

const manager = () => requireFarm({ roles: ["owner", "manager"] });
const refresh = () => {
  revalidatePath("/livestock", "layout");
  revalidatePath("/overview");
};

function toRow(input: unknown) {
  const parsed = livestockSchema.safeParse(input);
  if (!parsed.success) return null;
  const g = parsed.data;
  return { name: g.name, kind: g.kind, head_count: Number(g.headCount), status: g.status, notes: g.notes || null, feed_stage: g.feedStage || null };
}

export async function createGroupAction(input: unknown): Promise<Result> {
  const { farm } = await manager();
  const row = toRow(input);
  if (!row) return { ok: false, error: "Check the highlighted fields." };
  const supabase = await createClient();
  const { error } = await supabase.from("livestock_groups").insert({ ...row, farm_id: farm.id });
  if (error) return { ok: false, error: error.code === "23505" ? "There is already a group with that name." : "Could not add the group." };
  refresh();
  return { ok: true, message: `${row.name} added.` };
}

/** Head count changes are kept in the audit log (old and new value). */
export async function updateGroupAction(groupId: string, input: unknown): Promise<Result> {
  await manager();
  const row = toRow(input);
  if (!row) return { ok: false, error: "Check the highlighted fields." };
  const supabase = await createClient();
  const { error } = await supabase.from("livestock_groups").update(row).eq("id", groupId);
  if (error) return { ok: false, error: error.code === "23505" ? "There is already a group with that name." : "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function archiveGroupAction(groupId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.from("livestock_groups").update({ deleted_at: new Date().toISOString() }).eq("id", groupId);
  if (error) return { ok: false, error: "Could not remove the group." };
  refresh();
  redirect("/livestock");
}

/** Undo a wrong daily record: deaths go back on the count, feed back in stock. */
export async function voidRecordAction(recordId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_livestock_record", { p_id: recordId });
  if (error) return { ok: false, error: "Could not undo the record." };
  refresh();
  revalidatePath("/inventory", "layout");
  return { ok: true };
}
