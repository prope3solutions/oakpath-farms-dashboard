// Browser-only helpers for a logo the person picks from their phone or laptop:
// shrink it before upload (slow connections) and suggest brand colours from it.

import { contrastWithWhite } from "@/lib/validation";

export type PreparedLogo = { file: File; previewUrl: string; colours: { primary: string; accent: string } | null };

const MAX_SIDE = 512;
const ACCEPTED = ["image/png", "image/jpeg", "image/webp"];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image."));
    img.src = src;
  });
}

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

function hsl(r: number, g: number, b: number) {
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const mx = Math.max(R, G, B);
  const mn = Math.min(R, G, B);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (d === 0) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  return { h, s, l };
}

/**
 * Darken a colour until it makes a deep background (like the forest green of
 * the default look): white text on it must be easy to read, with room to spare.
 */
function darkEnough(r: number, g: number, b: number): string {
  let f = 1;
  while (f > 0.1 && contrastWithWhite(hex(r * f, g * f, b * f)) < 8) f -= 0.04;
  return hex(r * f, g * f, b * f);
}

/** Main and accent colours from the logo's most common non-white colours. */
export function suggestColours(img: HTMLImageElement): { primary: string; accent: string } | null {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
    if (a < 200) continue; // transparent
    if (r > 230 && g > 230 && b > 230) continue; // white background
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const cur = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    cur.n++;
    cur.r += r;
    cur.g += g;
    cur.b += b;
    buckets.set(key, cur);
  }
  const ranked = [...buckets.values()]
    .filter((x) => x.n >= 6)
    .map((x) => ({ n: x.n, r: x.r / x.n, g: x.g / x.n, b: x.b / x.n }))
    .map((x) => ({ ...x, ...hsl(x.r, x.g, x.b) }))
    .sort((a, b) => b.n - a.n);
  if (ranked.length === 0) return null;

  // Ignore pale tints (cream, off-white, JPEG fringe around a white background).
  const coloured = ranked.filter((x) => x.l < 0.82);
  if (coloured.length === 0) return null;

  // Main colour: the most common colour that has some colour in it (not grey), darkened.
  const main = coloured.find((x) => x.s > 0.25) ?? coloured[0];
  const primary = darkEnough(main.r, main.g, main.b);

  // Accent: a bright, strong colour with a clearly different hue.
  const hueGap = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const bright = (x: (typeof coloured)[number]) => x !== main && x.s > 0.55 && x.l > 0.4;
  const acc = coloured.find((x) => bright(x) && hueGap(x.h, main.h) > 35) ?? coloured.find(bright);
  const accent = acc ? hex(acc.r, acc.g, acc.b) : "#FFC954";
  return { primary, accent };
}

/** Shrinks the picked image to at most 512 px, keeps transparency, and reads its colours. */
export async function prepareLogo(file: File): Promise<PreparedLogo> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Use a PNG, JPG or WebP image.");
  if (file.size > 15 * 1024 * 1024) throw new Error("That image is too big. Use one under 15 MB.");
  const src = URL.createObjectURL(file);
  try {
    const img = await loadImage(src);
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not read that image.");
    ctx.drawImage(img, 0, 0, w, h);

    const toBlob = (type: string, q?: number) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, q));
    // PNG keeps a transparent background; fall back to WebP if it is large.
    let blob = await toBlob("image/png");
    let type = "image/png";
    if (!blob || blob.size > 900 * 1024) {
      blob = await toBlob("image/webp", 0.9);
      type = "image/webp";
    }
    if (!blob) throw new Error("Could not read that image.");
    const out = new File([blob], `logo.${type === "image/png" ? "png" : "webp"}`, { type });
    return { file: out, previewUrl: URL.createObjectURL(out), colours: suggestColours(img) };
  } finally {
    URL.revokeObjectURL(src);
  }
}
