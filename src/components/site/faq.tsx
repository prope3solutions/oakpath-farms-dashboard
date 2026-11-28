"use client";

import { useId, useState } from "react";

export type FaqItem = { q: string; a: string };

/** Questions that open one at a time; the answer drops down smoothly. */
export function Faq({ items }: { items: FaqItem[] }) {
  const base = useId();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="grid gap-3">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <div key={f.q} className={`rounded-2xl border bg-white transition-shadow duration-300 ease-out ${isOpen ? "shadow-[0_18px_40px_-26px_rgba(13,59,30,.5)]" : ""}`}>
            <h3>
              <button
                type="button"
                id={`${base}-q${i}`}
                aria-expanded={isOpen}
                aria-controls={`${base}-a${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-16 w-full items-center justify-between gap-4 rounded-2xl px-5 text-left font-sans text-[18px] font-semibold text-forest outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:px-6"
              >
                {f.q}
                <span aria-hidden="true" className={`text-[26px] leading-none font-normal text-leaf transition-transform duration-300 ease-out ${isOpen ? "rotate-45" : ""}`}>
                  +
                </span>
              </button>
            </h3>
            <div id={`${base}-a${i}`} role="region" aria-labelledby={`${base}-q${i}`} className="drop-rows" data-open={isOpen}>
              <div>
                <p className="drop-inner px-5 pb-5 text-[16px] text-muted-foreground sm:px-6">{f.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
