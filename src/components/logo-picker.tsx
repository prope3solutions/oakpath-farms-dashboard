"use client";

import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { type PreparedLogo, prepareLogo } from "@/lib/logo-image";

/**
 * Pick a logo image. It is shrunk in the browser, then handed to `onPicked`,
 * which uploads it and returns an error message if that failed.
 */
export function LogoPicker({
  label,
  hint,
  previewUrl,
  onPicked,
  onRemove,
}: {
  label: string;
  hint?: string;
  previewUrl?: string | null;
  onPicked: (logo: PreparedLogo) => Promise<string | undefined>;
  onRemove?: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(undefined);
    setBusy(true);
    try {
      const prepared = await prepareLogo(file);
      const err = await onPicked(prepared);
      if (err) setError(err);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read that image.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <span className="grid size-[72px] shrink-0 place-items-center overflow-hidden rounded-xl border bg-[repeating-conic-gradient(#f1f4ec_0_25%,#fff_0_50%)] bg-[length:16px_16px]">
          {busy ? (
            <LoaderCircle className="size-6 animate-spin text-muted-foreground" />
          ) : previewUrl ? (
            // A just-picked local preview or a stored logo; plain img so any address works.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewUrl} alt="Logo preview" className="size-full object-contain p-1.5" />
          ) : (
            <ImagePlus className="size-6 text-muted-foreground" />
          )}
        </span>
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={busy}
            className="inline-flex min-h-11 items-center rounded-xl border border-input bg-white px-4 text-[15px] font-semibold text-forest hover:border-forest/50 disabled:opacity-60"
          >
            {previewUrl ? "Change logo" : "Upload logo"}
          </button>
          {previewUrl && onRemove ? (
            <button type="button" onClick={onRemove} className="inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-[15px] font-medium text-muted-foreground hover:text-ink">
              <X className="size-4" /> Remove
            </button>
          ) : null}
        </div>
        <input ref={input} id={id} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : hint ? <p className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
