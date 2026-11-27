"use server";

import { createClient } from "@/lib/supabase/server";
import { type ActionResult, farmRequestSchema } from "@/lib/validation";

/** Public "Book a demo" form. Anyone can send; only platform admins can read. */
export async function requestFarmAction(input: unknown): Promise<ActionResult> {
  const parsed = farmRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some answers need fixing. Check the form and try again." };
  const v = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.rpc("request_farm", {
    p_full_name: v.fullName,
    p_farm_name: v.farmName,
    p_email: v.email,
    p_phone: v.phone,
    p_state: v.state,
    p_city: v.city,
    p_farm_types: v.farmTypes,
    p_team_size: v.teamSize,
    p_color_primary: v.colorPrimary,
    p_color_accent: v.colorAccent,
    p_contact_via: v.contactVia,
    p_best_time: v.bestTime,
    p_message: v.message,
  });
  if (error) {
    if (error.code === "54000") return { ok: false, error: error.message };
    return { ok: false, error: "We could not send your request. Please try again, or message us on WhatsApp." };
  }
  return { ok: true };
}
