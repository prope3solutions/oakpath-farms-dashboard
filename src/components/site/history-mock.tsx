"use client";

import { useEffect, useRef, useState } from "react";

// Example entries only. The third shows an undone sale: crossed out, with who did it.
const ENTRIES = [
  { time: "08:12", who: "Musa", text: "took out 3 bags of layer mash" },
  { time: "09:05", who: "Grace", text: "recorded 1,460 eggs" },
  { time: "10:40", who: "Amaka", text: "undid a wrong sale", struck: "₦120,000 · Mama Nkechi" },
  { time: "11:15", who: "Ibrahim", text: "marked an order paid" },
];

/** A small "farm history" card. Its lines rise in, one after another, when it scrolls into view. */
export function HistoryMock({ className = "" }: { className?: string }) {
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
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={`${seen ? "reveal-on" : ""} rounded-[24px] bg-white/[0.07] p-5 ring-1 ring-white/20 backdrop-blur-md sm:p-7 ${className}`}>
      <p className="text-[13px] font-semibold tracking-wide text-white/70 uppercase">Farm history · example</p>
      <ul className="mt-4 divide-y divide-white/10">
        {ENTRIES.map((e, i) => (
          <li key={e.time} className="reveal-item grid grid-cols-[48px_1fr] gap-3 py-3.5" style={{ transitionDelay: `${i * 140}ms` }}>
            <time className="pt-0.5 text-[14px] text-white/60 tabular-nums">{e.time}</time>
            <p className="text-[17px] leading-snug text-white">
              <b className="font-semibold">{e.who}</b> {e.text}
              {e.struck ? (
                <span className="mt-1 block text-[15px] text-white/60">
                  <s>{e.struck}</s> <span className="text-sun">· undone by {e.who}</span>
                </span>
              ) : null}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
