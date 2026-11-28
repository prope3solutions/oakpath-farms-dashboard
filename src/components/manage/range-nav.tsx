"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

type Item = { key: string; label: string; href: string };

/**
 * The 7 days / 30 days / 90 days / 12 months switch. The new choice lights up
 * the moment it is tapped (before the numbers arrive), and the page dims a
 * little while it loads, then the charts and figures animate to the new range.
 */
export function RangeNav({ items, current }: { items: Item[]; current: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [picked, setPicked] = useState(current);
  const [seen, setSeen] = useState(current);
  // When the real range arrives (or changes from elsewhere), follow it.
  if (seen !== current) {
    setSeen(current);
    setPicked(current);
  }

  useEffect(() => {
    document.documentElement.dataset.updating = pending ? "1" : "";
    return () => {
      document.documentElement.dataset.updating = "";
    };
  }, [pending]);

  return (
    <nav aria-label="Date range" aria-busy={pending} className="inline-flex rounded-full bg-[#E4ECDA] p-[3px]">
      {items.map((it) => (
        <a
          key={it.key}
          href={it.href}
          aria-current={it.key === picked ? "page" : undefined}
          onClick={(e) => {
            // Let ctrl/cmd-click open a new tab as usual.
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
            e.preventDefault();
            if (it.key === picked) return;
            setPicked(it.key);
            start(() => router.push(it.href, { scroll: false }));
          }}
          className="min-h-9 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground transition-[background-color,box-shadow,color] duration-200 ease-out aria-[current=page]:bg-white aria-[current=page]:font-bold aria-[current=page]:text-ink aria-[current=page]:shadow-[0_1px_3px_rgba(13,59,30,.18)]"
        >
          {it.label}
        </a>
      ))}
    </nav>
  );
}
