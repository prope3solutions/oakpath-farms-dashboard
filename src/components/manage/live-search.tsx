"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

/**
 * Search box that filters as you type. It writes `?q=` to the address and the
 * page re-reads it, so results can be bookmarked and need no Search button.
 */
export function LiveSearch({ initial, label, placeholder, param = "q" }: { initial: string; label: string; placeholder: string; param?: string }) {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(initial);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (text: string) => {
    const next = new URLSearchParams(params.toString());
    if (text.trim()) next.set(param, text.trim());
    else next.delete(param);
    next.delete("limit");
    const qs = next.toString();
    start(() => router.replace(qs ? `${path}?${qs}` : path, { scroll: false }));
  };

  return (
    <label className="relative block w-full max-w-sm">
      <span className="sr-only">{label}</span>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          setValue(e.target.value);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(e.target.value), 250);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            clearTimeout(timer.current);
            go(value);
          }
        }}
        className={`h-10 w-full rounded-xl border-0 bg-tint/70 pr-3 pl-9 text-[15px] ring-1 ring-black/5 transition-opacity outline-none placeholder:text-muted-foreground focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-forest/40 ${pending ? "opacity-70" : ""}`}
      />
    </label>
  );
}
