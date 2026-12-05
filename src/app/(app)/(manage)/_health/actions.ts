"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { HEALTH_TEMPLATES } from "@/lib/health-templates";
import { createClient } from "@/lib/supabase/server";
import { assignProgramSchema, programSchema, programStepSchema } from "@/lib/validation";

const manager = () => requireFarm({ roles: ["owner", "manager"] });
const refresh = () => {
  revalidatePath("/vaccines");
  revalidatePath("/medicine");
  revalidatePath("/livestock", "layout");
  revalidatePath("/home", "layout");
  revalidatePath("/overview");
};
const UUID = /^[0-9a-f-]{36}$/i;

export async function createProgramAction(input: unknown): Promise<Result> {
  const { farm } = await manager();
  const parsed = programSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Give the program a name." };
  const supabase = await createClient();
  const { error } = await supabase.from("health_programs").insert({ farm_id: farm.id, name: parsed.data.name });
  if (error) return { ok: false, error: "Could not add the program." };
  refresh();
  return { ok: true, message: "Program added. Now add its steps." };
}

/** Copies a ready-made schedule (e.g. the vet chart) into the farm as its own program. */
export async function applyTemplateAction(key: string): Promise<Result> {
  const { farm } = await manager();
  const t = HEALTH_TEMPLATES.find((x) => x.key === key);
  if (!t) return { ok: false, error: "Unknown template." };
  const supabase = await createClient();
  const { data: program, error } = await supabase.from("health_programs").insert({ farm_id: farm.id, name: t.name, notes: t.source }).select("id").single();
  if (error || !program) return { ok: false, error: "Could not add the program." };
  const { error: stepsError } = await supabase.from("health_program_steps").insert(
    t.steps.map((s) => ({
      farm_id: farm.id,
      program_id: program.id,
      day_from: s.dayFrom,
      day_to: s.dayTo ?? null,
      title: s.title,
      route: s.route ?? null,
      remark: s.remark ?? null,
      kind: s.kind ?? "vaccine",
    })),
  );
  if (stepsError) return { ok: false, error: "The program was added but its steps were not. Try again." };
  refresh();
  return { ok: true, message: `Added "${t.name}" with ${t.steps.length} steps. Check them with your vet.` };
}

export async function removeProgramAction(programId: string): Promise<Result> {
  const { farm } = await manager();
  if (!UUID.test(programId)) return { ok: false, error: "Not found." };
  const supabase = await createClient();
  const { count } = await supabase
    .from("livestock_groups")
    .select("id", { count: "exact", head: true })
    .eq("farm_id", farm.id)
    .eq("program_id", programId)
    .is("deleted_at", null);
  if (count) return { ok: false, error: "Some groups still follow this program. Change them first." };
  const { error } = await supabase.from("health_programs").update({ deleted_at: new Date().toISOString() }).eq("id", programId);
  if (error) return { ok: false, error: "Could not remove it." };
  refresh();
  return { ok: true };
}

export async function addStepAction(programId: string, input: unknown): Promise<Result> {
  const { farm } = await manager();
  const parsed = programStepSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the step." };
  if (!UUID.test(programId)) return { ok: false, error: "Not found." };
  const s = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("health_program_steps").insert({
    farm_id: farm.id,
    program_id: programId,
    day_from: Number(s.dayFrom),
    day_to: s.dayTo === "" ? null : Number(s.dayTo),
    title: s.title,
    route: s.route || null,
    remark: s.remark || null,
    item_id: s.itemId || null,
    kind: s.kind,
  });
  if (error) return { ok: false, error: "Could not add the step." };
  refresh();
  return { ok: true, message: "Step added." };
}

/** Which stock item (vaccine or drug) a step uses, so giving it takes it out of stock. */
export async function setStepItemAction(stepId: string, itemId: string): Promise<Result> {
  await manager();
  if (!UUID.test(stepId) || (itemId && !UUID.test(itemId))) return { ok: false, error: "Not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("health_program_steps").update({ item_id: itemId || null }).eq("id", stepId);
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true };
}

export async function removeStepAction(stepId: string): Promise<Result> {
  await manager();
  if (!UUID.test(stepId)) return { ok: false, error: "Not found." };
  const supabase = await createClient();
  const { error } = await supabase.from("health_program_steps").update({ deleted_at: new Date().toISOString() }).eq("id", stepId);
  if (error) return { ok: false, error: "Could not remove the step." };
  refresh();
  return { ok: true };
}

/** Which program a group follows, and from what date (hatch or arrival). */
export async function assignProgramAction(groupId: string, input: unknown): Promise<Result> {
  await manager();
  const parsed = assignProgramSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the date." };
  if (!UUID.test(groupId)) return { ok: false, error: "Not found." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("livestock_groups")
    .update({ program_id: parsed.data.programId || null, started_on: parsed.data.programId ? parsed.data.startedOn : null })
    .eq("id", groupId);
  if (error) return { ok: false, error: "Could not save." };
  refresh();
  return { ok: true, message: "Saved." };
}

export async function voidDoseAction(doseId: string): Promise<Result> {
  await manager();
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_dose", { p_id: doseId });
  if (error) return { ok: false, error: "Could not undo it." };
  refresh();
  revalidatePath("/inventory", "layout");
  return { ok: true };
}
