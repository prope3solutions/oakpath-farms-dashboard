"use server";

import { revalidatePath } from "next/cache";
import type { Result } from "@/components/manage/action-button";
import { requireFarm } from "@/lib/farm";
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
