"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatedNumber } from "@/components/manage/animated-number";

// Example figures only (kobo). Profit is money in minus money out.
const STATS = [
  { label: "Money in", kobo: 482_000_000, hot: false },
  { label: "Money out", kobo: 231_000_000, hot: false },
  { label: "Profit", kobo: 251_000_000, hot: true },
];
const BARS = [42, 55, 48, 63, 58, 72, 66, 81, 77, 88, 84, 95];

/**
 * The owners' example card. When it scrolls into view the figures count up
 * and the bars fill from the bottom, left to right, once.
 */
export function OwnersStats() {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className="rounded-[24px] bg-white/10 p-6 ring-1 ring-white/20 backdrop-blur-md sm:p-8">
      <p className="text-[13px] font-semibold tracking-wide text-white/70 uppercase">Last 30 days · example</p>
      <dl className="mt-5 grid gap-5 min-[480px]:grid-cols-3 min-[480px]:gap-4">
        {STATS.map((s) => (
          <div key={s.label} className="flex items-baseline justify-between gap-4 min-[480px]:block">
            <dt className="text-[13px] text-white/70">{s.label}</dt>
            <dd className={`font-heading text-[30px] leading-none font-semibold tabular-nums min-[480px]:mt-1 sm:text-[34px] ${s.hot ? "text-sun" : "text-white"}`}>
              {/* Counts from 0 once the card is on screen. */}
              <AnimatedNumber value={seen ? s.kobo : 0} />
            </dd>
          </div>
        ))}
      </dl>
      <div aria-hidden="true" className="mt-7 flex h-24 items-end gap-1.5">
        {BARS.map((h, i, a) => (
          <span
            key={i}
            className={`bar-grow flex-1 rounded-t-[3px] ${i === a.length - 1 ? "bg-sun" : "bg-white/45"}`}
            style={{ height: `${h}%`, transformOrigin: "50% 100%", animationDelay: `${i * 70}ms`, animationPlayState: seen ? "running" : "paused" }}
          />
        ))}
      </div>
      <p className="mt-6 text-[15px] text-white/85">Layer mash: 5 days left. One customer owes ₦320,000.</p>
    </div>
  );
}
