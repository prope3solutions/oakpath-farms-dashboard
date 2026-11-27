"use client";

import { ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { Button } from "@/components/ui/button";

/** Header for a worker entry screen: a big Back link and the title. */
export function EntryHeader({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-5">
      <Link
        href="/home"
        className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-forest hover:bg-tint"
      >
        <ArrowLeft className="size-5" /> Home
      </Link>
      <h1 className="mt-1 text-[32px] leading-tight text-forest">{title}</h1>
      {intro ? <p className="mt-1 text-muted-foreground">{intro}</p> : null}
    </div>
  );
}

export type Choice = { value: string; label: string; sub?: string; warn?: boolean };

/** Large tappable radio cards: easier than a drop-down on a phone. */
export function ChoiceCards({
  legend,
  choices,
  register,
  error,
  columns = 1,
}: {
  legend: string;
  choices: Choice[];
  register: UseFormRegisterReturn;
  error?: string;
  columns?: 1 | 2;
}) {
  return (
    <fieldset className="grid gap-2" aria-invalid={error ? true : undefined}>
      <legend className="mb-2 text-[15px] font-semibold">{legend}</legend>
      <div className={columns === 2 ? "grid grid-cols-2 gap-2" : "grid gap-2"}>
        {choices.map((c) => (
          <label
            key={c.value}
            className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-white px-3.5 py-2.5 transition-colors has-checked:border-forest has-checked:bg-tint has-focus-visible:outline-3 has-focus-visible:outline-forest-2"
          >
            <input type="radio" value={c.value} className="peer sr-only" {...register} />
            <span
              aria-hidden="true"
              className="grid size-6 shrink-0 place-items-center rounded-full border-2 border-input bg-white text-white peer-checked:border-forest peer-checked:bg-forest"
            >
              <Check className="size-4" strokeWidth={3} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-semibold leading-snug">{c.label}</span>
              {c.sub ? <span className={c.warn ? "text-sm font-medium text-bad" : "text-sm text-muted-foreground"}>{c.sub}</span> : null}
            </span>
          </label>
        ))}
      </div>
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </fieldset>
  );
}

/** The big, unmistakable "Saved" confirmation. */
export function SavedPanel({
  message,
  detail,
  againLabel,
  onAgain,
}: {
  message: string;
  detail?: string;
  againLabel: string;
  onAgain: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      aria-live="polite"
      className="flex flex-col items-center rounded-2xl border-2 border-leaf bg-good-bg px-5 py-8 text-center outline-none"
    >
      <span className="grid size-20 place-items-center rounded-full bg-leaf text-white">
        <Check className="size-11" strokeWidth={3} />
      </span>
      <p className="mt-4 font-heading text-[34px] leading-none text-forest">Saved</p>
      <p className="mt-3 text-lg font-semibold">{message}</p>
      {detail ? <p className="mt-1 text-muted-foreground">{detail}</p> : null}
      <div className="mt-6 grid w-full gap-2">
        <Button size="touch" onClick={onAgain}>
          {againLabel}
        </Button>
        <Button asChild size="touch" variant="outline">
          <Link href="/home">Back to home</Link>
        </Button>
      </div>
    </div>
  );
}

/** Sticky save button so it is always within thumb reach. */
export function SaveBar({ pending, label = "Save" }: { pending: boolean; label?: string }) {
  return (
    <div className="sticky bottom-0 -mx-4 mt-2 bg-gradient-to-t from-background via-background to-transparent px-4 pt-4 pb-4">
      <Button type="submit" size="touch" className="w-full text-lg" disabled={pending}>
        {pending ? "Saving…" : label}
      </Button>
    </div>
  );
}

/** Multi-line note field. */
export function NoteField({ id, register, label = "Note (optional)", placeholder }: { id: string; register: UseFormRegisterReturn; label?: string; placeholder?: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      <textarea
        id={id}
        rows={2}
        placeholder={placeholder}
        className="min-h-20 w-full rounded-lg border border-input bg-white px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        {...register}
      />
    </div>
  );
}

/** New client-side id for an entry, so retries never save twice. */
export function newEntryId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID needs https; this fallback covers testing on a phone over plain http.
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
