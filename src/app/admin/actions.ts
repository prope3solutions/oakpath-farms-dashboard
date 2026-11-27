"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { isPlatformAdmin } from "@/lib/farm";
import { inviteLink } from "@/lib/invite-link";
import { createClient } from "@/lib/supabase/server";

export type ApproveResult = { ok: true; link: string } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function guard(id: string) {
  const user = await requireUser("/admin");
  if (!UUID.test(id) || !(await isPlatformAdmin(user.id))) return false;
  return true;
}

/** Creates the farm with the requested name and colours, and returns the owner's link. */
export async function approveRequestAction(id: string): Promise<ApproveResult> {
  if (!(await guard(id))) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("approve_farm_request", { p_request: id });
  if (error || !data) return { ok: false, error: error?.message ?? "Could not approve." };
  revalidatePath("/admin");
  return { ok: true, link: inviteLink(data) };
}

export async function declineRequestAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await guard(id))) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decline_farm_request", { p_request: id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
