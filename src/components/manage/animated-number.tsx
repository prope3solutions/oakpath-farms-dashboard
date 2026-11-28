"use client";

import { useEffect, useRef, useState } from "react";
import { compact, naira } from "@/lib/money";

/**
 * A money figure that counts up (or down) to its new value, for example when the
 * date range changes. It starts from whatever it was showing, so it never
 * jumps. People who ask for less motion just see the final figure.
 */
export function AnimatedNumber({ value, format = "compact" }: { value: number; format?: "compact" | "naira" | "plain" }) {
  const [shown, setShown] = useState(value);
  // What is on screen right now: a first load counts up from 0, a change counts from the old value.
  const from = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = first.current ? 0 : from.current;
    first.current = false;
    if (reduce || start === value) {
      from.current = value;
      const id = requestAnimationFrame(() => setShown(value));
      return () => cancelAnimationFrame(id);
    }
    const t0 = performance.now();
    const length = 900;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / length);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = start + (value - start) * eased;
      from.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const n = Math.round(shown);
  return <>{format === "naira" ? naira(n) : format === "plain" ? n.toLocaleString("en-NG") : compact(n)}</>;
}
