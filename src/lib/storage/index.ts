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

// ---------------------------------------------------------------------------
// Record photos (private): farms/<farm id>/<uuid>.jpg in the "photos" bucket
// ---------------------------------------------------------------------------
const PHOTO_BUCKET = "photos";
const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" } as const;
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export type PhotoUpload = { ok: true; path: string } | { ok: false; error: string };

/** Stores a photo in the farm's private folder. Storage rules check the person is in that farm. */
export async function uploadPhoto(file: File, farmId: string): Promise<PhotoUpload> {
  const ext = PHOTO_TYPES[file.type as keyof typeof PHOTO_TYPES];
  if (!ext) return { ok: false, error: "Use a photo (JPG, PNG or WebP)." };
  if (file.size > PHOTO_MAX_BYTES) return { ok: false, error: "That photo is too big. Use one under 5 MB." };
  if (file.size === 0) return { ok: false, error: "That file is empty." };
  const path = `farms/${farmId}/${crypto.randomUUID()}.${ext}`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: file.type, upsert: false });
  if (error) return { ok: false, error: "Could not upload the photo. Check your connection and try again." };
  return { ok: true, path };
}

/** Is this one of this farm's stored photos? (So forms can't point at other files.) */
export function isFarmPhotoPath(path: string, farmId: string): boolean {
  const prefix = `farms/${farmId}/`;
  return path.startsWith(prefix) && /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(path.slice(prefix.length));
}

/** Short-lived links (1 hour) to show private photos. Paths the person may not see are left out. */
export async function photoLinks(paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (paths.length === 0) return out;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrls([...new Set(paths)], 3600);
  for (const d of data ?? []) if (d.path && d.signedUrl && !d.error) out.set(d.path, d.signedUrl);
  return out;
}
