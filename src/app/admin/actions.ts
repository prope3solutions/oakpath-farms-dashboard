"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import { farmReadyEmail } from "@/lib/email/templates";
import { isPlatformAdmin } from "@/lib/farm";
import { inviteLink } from "@/lib/invite-link";
import { logoUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { contrastWithWhite } from "@/lib/validation";

export type ApproveResult = { ok: true; link: string; emailed: boolean } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX = /^#[0-9a-f]{6}$/i;

async function guard(id: string) {
  const user = await requireUser("/admin");
  return UUID.test(id) && (await isPlatformAdmin(user.id));
}

/**
 * Creates the farm with its name, logo and colours (as adjusted by the admin),
 * emails the owner their link, and returns the link to share another way too.
 */
export async function approveRequestAction(id: string, colours: { primary: string; accent: string }): Promise<ApproveResult> {
  if (!(await guard(id))) return { ok: false, error: "Not allowed." };
  if (!HEX.test(colours.primary) || !HEX.test(colours.accent)) return { ok: false, error: "Pick both colours." };
  if (contrastWithWhite(colours.primary) < 4.5) return { ok: false, error: "The main colour is too light for white text. Pick a darker one." };

  const supabase = await createClient();
  const { data: req } = await supabase.from("farm_requests").select("full_name, farm_name, email, logo_path, status").eq("id", id).single();
  if (!req) return { ok: false, error: "Request not found." };

  const { data: token, error } = await supabase.rpc("approve_farm_request", {
    p_request: id,
    p_color_primary: colours.primary.toUpperCase(),
    p_color_accent: colours.accent.toUpperCase(),
    p_logo_url: req.logo_path ? logoUrl(req.logo_path) : undefined,
  });
  if (error || !token) return { ok: false, error: error?.message ?? "Could not approve." };

  const link = inviteLink(token);
  const { sent } = await sendEmail(farmReadyEmail(req.email, { firstName: req.full_name.split(" ")[0], farmName: req.farm_name, link }));
  return { ok: true, link, emailed: sent };
}

export async function declineRequestAction(id: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await guard(id))) return { ok: false, error: "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("decline_farm_request", { p_request: id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}
