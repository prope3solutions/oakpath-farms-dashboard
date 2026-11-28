// The app's only door to file storage. Pages and actions call these and never
// the storage provider directly, so a move away from Supabase Storage means
// rewriting this file (and the storage adapter migration) only.

import { createClient } from "@/lib/supabase/server";
import { supabaseEnv } from "@/lib/supabase/env";

const LOGO_BUCKET = "logos";
const LOGO_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" } as const;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

export type UploadResult = { ok: true; path: string; url: string } | { ok: false; error: string };

/** Public web address of a stored logo. */
export function logoUrl(path: string): string {
  return `${supabaseEnv().url}/storage/v1/object/public/${LOGO_BUCKET}/${path}`;
}

/** Is this address one of our stored logos? (So forms can't smuggle in other URLs.) */
export function isStoredLogoPath(path: string, folder: "requests" | `farms/${string}`): boolean {
  if (!path.startsWith(`${folder}/`)) return false;
  return /^[0-9a-f-]{36}\.(png|jpg|webp)$/.test(path.slice(folder.length + 1));
}

/**
 * Stores a logo image. `folder` is "requests" (Book a demo, anyone) or
 * "farms/<farm id>" (owners). Storage rules re-check who may write where.
 */
export async function uploadLogo(file: File, folder: "requests" | `farms/${string}`): Promise<UploadResult> {
  const ext = LOGO_TYPES[file.type as keyof typeof LOGO_TYPES];
  if (!ext) return { ok: false, error: "Use a PNG, JPG or WebP image." };
  if (file.size > LOGO_MAX_BYTES) return { ok: false, error: "That image is too big. Use one under 2 MB." };
  if (file.size === 0) return { ok: false, error: "That file is empty." };

  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from(LOGO_BUCKET).upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) return { ok: false, error: "Could not upload the logo. Please try again." };
  return { ok: true, path, url: logoUrl(path) };
}
