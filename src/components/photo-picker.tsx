"use client";

import { Camera, LoaderCircle, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { preparePhoto } from "@/lib/photo-image";

/**
 * "Add photo" for a record. Opens the camera on phones (or the gallery),
 * shrinks the photo, uploads it with `upload`, and reports the stored path.
 */
export function PhotoPicker({
  label = "Photo (optional)",
  upload,
  onChange,
}: {
  label?: string;
  upload: (form: FormData) => Promise<{ ok: true; path: string } | { ok: false; error: string }>;
  onChange: (path: string | null) => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string>();

  const pick = async (file?: File) => {
    if (!file) return;
    setError(undefined);
    setBusy(true);
    try {
      const p = await preparePhoto(file);
      const fd = new FormData();
      fd.append("photo", p.file);
      const r = await upload(fd);
      if (!r.ok) {
        setError(r.error);
        return;
      }
      setPreview(p.previewUrl);
      onChange(r.path);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not add the photo.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="grid gap-1.5">
      <span className="text-[15px] font-semibold">{label}</span>
      {preview ? (
        <div className="flex items-center gap-3">
          {/* A local preview of the photo just taken. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Photo added" className="size-20 rounded-xl border object-cover" />
          <button
            type="button"
            onClick={() => {
              setPreview(undefined);
              onChange(null);
            }}
            className="inline-flex min-h-11 items-center gap-1 rounded-xl px-3 font-medium text-muted-foreground hover:text-ink"
          >
            <X className="size-4" /> Remove photo
          </button>
        </div>
      ) : (
        <label
          htmlFor={id}
          className={`flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-white px-4 font-semibold text-forest hover:border-forest/50 has-focus-visible:outline-3 has-focus-visible:outline-forest-2 ${busy ? "pointer-events-none opacity-70" : ""}`}
        >
          {busy ? <LoaderCircle className="size-5 animate-spin" /> : <Camera className="size-5" />}
          {busy ? "Adding photo…" : "Take or add a photo"}
        </label>
      )}
      <input ref={input} id={id} type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}

/** A small photo that opens full size. */
export function PhotoThumb({ url, label = "Photo" }: { url: string; label?: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block shrink-0" aria-label={`Open ${label.toLowerCase()}`}>
      {/* Private photo through a short-lived link. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={label} className="size-12 rounded-lg border object-cover" loading="lazy" />
    </a>
  );
}
