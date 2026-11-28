// Browser-only: shrink a phone photo before upload so it goes through on a
// slow connection. A 12 MP camera photo (4-6 MB) becomes about 200-400 KB.

const MAX_SIDE = 1600;

export async function preparePhoto(file: File): Promise<{ file: File; previewUrl: string }> {
  if (!file.type.startsWith("image/")) throw new Error("Choose a photo.");
  if (file.size > 25 * 1024 * 1024) throw new Error("That photo is too big.");
  const src = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error("Could not read that photo. Try another one."));
      i.src = src;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not read that photo.");
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.75));
    if (!blob) throw new Error("Could not read that photo.");
    const out = new File([blob], "photo.jpg", { type: "image/jpeg" });
    return { file: out, previewUrl: URL.createObjectURL(out) };
  } finally {
    URL.revokeObjectURL(src);
  }
}
