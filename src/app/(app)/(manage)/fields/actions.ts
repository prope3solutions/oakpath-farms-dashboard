"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { fieldSchema, workLogSchema } from "@/lib/validation";

const manager = () => requireFarm({ roles: ["owner", "manager"] });
const refresh = () => {
  revalidatePath("/fields", "layout");
  revalidatePath("/overview");
};

function toRow(input: unknown) {
  const parsed = fieldSchema.safeParse(input);
  if (!parsed.success) return null;
  const f = parsed.data;
  return {
    name: f.name,
    crop: f.crop || null,
    area_ha: f.area ? Number(f.area) : null,
    stage: f.stage,
    planted_on: f.plantedOn || null,
    harvest_on: f.harvestOn || null,
    issue: f.stage === "attention" ? f.issue || null : null,
  };
}

export async function createFieldAction(input: unknown): Promise<Result> {
  const { farm } = await manager();
  const row = toRow(input);
  if (!row) return { ok: false, error: "Check the highlighted fields." };
  const supabase = await createClient();
  const { error } = await supabase.from("fields").insert({ ...row, farm_id: farm.id });
  if (error) return { ok: false, error: error.code === "23505" ? "There is already a field with that name." : "Could not add the field." };
  refresh();
  return { ok: true, message: `Field ${row.name} added.` };
}

export async function updateFieldAction(fieldId: string, input: unknown): Promise<Result> {
  await manager();
  const row = toRow(input);
  if (!row) return { ok: false, error: "Check the highlighted fields." };
  const supabase = await createClient();
  const { error } = await supabase.from("fields").update(row).eq("id", fieldId);
  if (error) return { ok: false, error: error.code === "23505" ? "There is already a field with that name." : "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

/** Work done on a field is kept as a finished task linked to it. */
export async function logFieldWorkAction(fieldId: string, input: unknown): Promise<Result> {
  const { farm, user } = await manager();
  const parsed = workLogSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Say what was done." };
  const supabase = await createClient();
  const now = new Date().toISOString();
  const { error } = await supabase.from("tasks").insert({
    farm_id: farm.id,
    field_id: fieldId,
    title: parsed.data.title,
    assigned_to: user.id,
    done_at: now,
    done_by: user.id,
  });
  if (error) return { ok: false, error: "Could not log the work." };
  refresh();
  return { ok: true, message: "Work logged." };
}

export async function archiveFieldAction(fieldId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.from("fields").update({ deleted_at: new Date().toISOString() }).eq("id", fieldId);
  if (error) return { ok: false, error: "Could not remove the field." };
  refresh();
  redirect("/fields");
}
