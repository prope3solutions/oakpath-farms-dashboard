"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { sendEmail } from "@/lib/email";
import { staffInviteEmail } from "@/lib/email/templates";
import { inviteLink } from "@/lib/invite-link";
import { zonedToUtc } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { inviteSchema, taskSchema } from "@/lib/validation";

export type InviteResult = { ok: true; link: string; email: string; emailed: boolean } | { ok: false; error: string };

const refresh = () => {
  revalidatePath("/team");
  revalidatePath("/overview");
  revalidatePath("/livestock");
  revalidatePath("/fields", "layout");
};

// ---------------------------------------------------------------------------
// Staff (owner only; RLS enforces this too)
// ---------------------------------------------------------------------------
export async function createInviteAction(input: unknown): Promise<InviteResult> {
  const { farm } = await requireFarm({ roles: ["owner"] });
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the email address." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invites")
    .insert({ farm_id: farm.id, email: parsed.data.email, role: parsed.data.role, job_title: parsed.data.jobTitle || null })
    .select("token")
    .single();
  if (error) {
    if (error.code === "23505") return { ok: false, error: "This person already has an open invite. Cancel it first to send a new one." };
    return { ok: false, error: "Could not create the invite. Please try again." };
  }
  revalidatePath("/team");
  const link = inviteLink(data.token);
  const { sent } = await sendEmail(staffInviteEmail(parsed.data.email, { farmName: farm.name, role: parsed.data.role, link }));
  return { ok: true, link, email: parsed.data.email, emailed: sent };
}

export async function cancelInviteAction(inviteId: string): Promise<Result> {
  await requireFarm({ roles: ["owner"] });
  const supabase = await createClient();
  const { error } = await supabase.from("invites").update({ deleted_at: new Date().toISOString() }).eq("id", inviteId);
  if (error) return { ok: false, error: "Could not cancel the invite." };
  revalidatePath("/team");
  return { ok: true };
}

export async function changeRoleAction(membershipId: string, role: "owner" | "manager" | "worker"): Promise<Result> {
  await requireFarm({ roles: ["owner"] });
  const supabase = await createClient();
  const { error } = await supabase.from("memberships").update({ role }).eq("id", membershipId);
  if (error) return { ok: false, error: error.message.includes("at least one owner") ? "The farm must keep at least one owner." : "Could not change the role." };
  refresh();
  return { ok: true };
}

/** Removes someone's access. Everything they recorded stays. */
export async function removeMemberAction(membershipId: string): Promise<Result> {
  const { user } = await requireFarm({ roles: ["owner"] });
  const supabase = await createClient();
  const { data: m } = await supabase.from("memberships").select("user_id").eq("id", membershipId).maybeSingle();
  if (m?.user_id === user.id) return { ok: false, error: "You cannot remove yourself." };
  const { error } = await supabase.from("memberships").update({ deleted_at: new Date().toISOString() }).eq("id", membershipId);
  if (error) return { ok: false, error: error.message.includes("at least one owner") ? "The farm must keep at least one owner." : "Could not remove this person." };
  refresh();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Tasks (owner and manager)
// ---------------------------------------------------------------------------
export async function createTaskAction(input: unknown): Promise<Result> {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the highlighted fields." };
  const t = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").insert({
    farm_id: farm.id,
    title: t.title,
    assigned_to: t.assignedTo || null,
    field_id: t.fieldId || null,
    livestock_group_id: t.groupId || null,
    priority: t.priority,
    due_at: t.dueDate ? zonedToUtc(t.dueDate, t.dueTime || "09:00", farm.timezone) : null,
  });
  if (error) return { ok: false, error: "Could not add the task." };
  refresh();
  return { ok: true, message: "Task added." };
}

export async function setTaskDoneAction(taskId: string, done: boolean): Promise<Result> {
  const { user } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update(done ? { done_at: new Date().toISOString(), done_by: user.id } : { done_at: null, done_by: null })
    .eq("id", taskId);
  if (error) return { ok: false, error: "Could not update the task." };
  refresh();
  return { ok: true };
}

export async function deleteTaskAction(taskId: string): Promise<Result> {
  await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { error } = await supabase.from("tasks").update({ deleted_at: new Date().toISOString() }).eq("id", taskId);
  if (error) return { ok: false, error: "Could not remove the task." };
  refresh();
  return { ok: true };
}
