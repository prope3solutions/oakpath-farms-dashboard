"use client";

import { useEffect, useState } from "react";

/**
 * A horizontal bar that fills from empty up to its value, like a bottle
 * filling. Give it a `key` that changes with the date range so it fills
 * again when the range changes.
 */
export function FillBar({ percent, color, delay = 0 }: { percent: number; color: string; delay?: number }) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    // Two frames so the browser paints the empty bar before it grows.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setWidth(percent));
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [percent]);
  return (
    <i
      className="block h-full rounded-full motion-reduce:!transition-none"
      style={{ width: `${width}%`, background: color, transition: `width 900ms cubic-bezier(.22,1,.36,1) ${delay}ms` }}
    />
  );
}
