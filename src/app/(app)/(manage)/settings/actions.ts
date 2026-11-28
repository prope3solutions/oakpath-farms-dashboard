"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
import { uploadLogo, type UploadResult } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { farmSettingsSchema } from "@/lib/validation";

export async function saveFarmSettingsAction(input: unknown): Promise<Result> {
  const { farm } = await requireFarm({ roles: ["owner"] });
  const parsed = farmSettingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  const s = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase
    .from("farms")
    .update({
      name: s.name,
      logo_url: s.logoUrl || null,
      color_primary: s.colorPrimary || null,
      color_accent: s.colorAccent || null,
      timezone: s.timezone,
    })
    .eq("id", farm.id);
  if (error) return { ok: false, error: "Could not save the settings." };
  // Name, logo and colours show on every screen.
  revalidatePath("/", "layout");
  return { ok: true, message: "Saved. The new look applies everywhere." };
}

/** Stores a new logo for the farm. It takes effect when the owner taps Save. */
export async function uploadFarmLogoAction(form: FormData): Promise<UploadResult> {
  const { farm } = await requireFarm({ roles: ["owner"] });
  const file = form.get("logo");
  if (!(file instanceof File)) return { ok: false, error: "Choose an image." };
  return uploadLogo(file, `farms/${farm.id}`);
}
