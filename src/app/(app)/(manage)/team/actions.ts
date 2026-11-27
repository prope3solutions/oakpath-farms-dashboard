"use server";

import { revalidatePath } from "next/cache";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { inviteSchema } from "@/lib/validation";

export type InviteResult = { ok: true; link: string; email: string } | { ok: false; error: string };

function inviteLink(token: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return `${site.replace(/\/$/, "")}/invite/${token}`;
}

export async function createInviteAction(input: unknown): Promise<InviteResult> {
  const { farm } = await requireFarm({ roles: ["owner"] });
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the email address." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invites")
    .insert({
      farm_id: farm.id,
      email: parsed.data.email,
      role: parsed.data.role,
      job_title: parsed.data.jobTitle || null,
    })
    .select("token")
    .single();

  if (error) {
    if (error.code === "23505") return { ok: false, error: "This person already has an open invite. Cancel it first to send a new one." };
    return { ok: false, error: "Could not create the invite. Please try again." };
  }
  revalidatePath("/team");
  return { ok: true, link: inviteLink(data.token), email: parsed.data.email };
}

export async function cancelInviteAction(inviteId: string) {
  await requireFarm({ roles: ["owner"] });
  const supabase = await createClient();
  await supabase.from("invites").update({ deleted_at: new Date().toISOString() }).eq("id", inviteId);
  revalidatePath("/team");
}
