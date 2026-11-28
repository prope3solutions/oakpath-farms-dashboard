"use server";

import { after } from "next/server";
import { adminInbox, sendEmail } from "@/lib/email";
import { newRequestEmail, requestReceivedEmail } from "@/lib/email/templates";
import { CONTACT_VIA } from "@/lib/farm-request";
import { isStoredLogoPath, uploadLogo, type UploadResult } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, farmRequestSchema } from "@/lib/validation";

/** Logo picked on the Book a demo form. Stored before the form is sent. */
export async function uploadRequestLogoAction(form: FormData): Promise<UploadResult> {
  const file = form.get("logo");
  if (!(file instanceof File)) return { ok: false, error: "Choose an image." };
  return uploadLogo(file, "requests");
}

/** Public "Book a demo" form. Anyone can send; only platform admins can read. */
export async function requestFarmAction(input: unknown, logoPath?: string): Promise<ActionResult> {
  const parsed = farmRequestSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Some answers need fixing. Check the form and try again." };
  const v = parsed.data;
  const logo = logoPath && isStoredLogoPath(logoPath, "requests") ? logoPath : null;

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
    p_logo_path: logo ?? undefined,
  });
  if (error) {
    if (error.code === "54000") return { ok: false, error: error.message };
    return { ok: false, error: "We could not send your request. Please try again, or message us on WhatsApp." };
  }

  // Emails go out after the reply, so a slow mail server never holds up the form.
  after(async () => {
    const via = CONTACT_VIA.find((c) => c.value === v.contactVia)?.label.toLowerCase() ?? "phone";
    await sendEmail(requestReceivedEmail(v.email, { firstName: v.fullName.split(" ")[0], farmName: v.farmName, contactVia: via }));
    const inbox = adminInbox();
    if (inbox) {
      await sendEmail(
        newRequestEmail(inbox, {
          fullName: v.fullName,
          farmName: v.farmName,
          email: v.email,
          phone: v.phone,
          place: [v.city, v.state].filter(Boolean).join(", "),
          farmTypes: v.farmTypes,
          teamSize: v.teamSize,
          message: v.message,
        }),
      );
    }
  });
  return { ok: true };
}
