// Builds the installable-app icons from assets/logo-mark.png.
// Run once after the logo changes:  node scripts/make-icons.mjs
// (sharp ships with Next.js, so no extra dependency.)
import sharp from "sharp";

const SRC = "assets/logo-mark.png";
const BG = "#0D3B1E"; // forest

async function icon(size, out, { maskable = false } = {}) {
  // Maskable icons keep the mark inside the central safe zone (80%).
  const inner = Math.round(size * (maskable ? 0.62 : 0.78));
  const mark = await sharp(SRC).resize(inner, inner, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: mark, gravity: "center" }])
    .png()
    .toFile(out);
  console.log("wrote", out);
}

await icon(192, "public/icons/icon-192.png");
await icon(512, "public/icons/icon-512.png");
await icon(512, "public/icons/icon-maskable-512.png", { maskable: true });
await icon(180, "src/app/apple-icon.png");
await sharp(SRC).resize(64, 64, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile("src/app/icon.png");
console.log("wrote src/app/icon.png");
