"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireFarm } from "@/lib/farm";
import { LANG_COOKIE, LANGS } from "@/lib/i18n";

/** Remember this person's language on this phone for a year. */
export async function setLanguageAction(formData: FormData) {
  await requireFarm();
  const value = String(formData.get("lang") ?? "");
  if (!LANGS.some((l) => l.value === value)) return;
  (await cookies()).set(LANG_COOKIE, value, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  revalidatePath("/home", "layout");
}
