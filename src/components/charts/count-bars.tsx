"use client";

import { useEffect, useRef, useState } from "react";

// Bars for counts per day (eggs, deaths). Plain SVG like the other charts.
// Hover or tap a bar and the app's own card shows the day and the number.
// The chart scales to its box, so the card is placed with percentages.

export function CountBars({
  days,
  values,
  label,
  unit = "eggs",
  color = "var(--leaf)",
  height = 180,
}: {
  days: string[]; // YYYY-MM-DD
  values: number[];
  label: string;
  /** What is being counted, shown in the card: "eggs", "deaths". */
  unit?: string;
  color?: string;
  height?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const root = useRef<HTMLDivElement>(null);
  // On a phone the card stays after the finger lifts; tapping anywhere else closes it.
  useEffect(() => {
    if (active === null) return;
    const away = (ev: PointerEvent) => {
      if (!root.current?.contains(ev.target as Node)) setActive(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [active]);
  const W = 640;
  const pad = { l: 44, r: 8, t: 10, b: 24 };
  const max = Math.max(1, ...values);
  const step = Math.pow(10, Math.floor(Math.log10(max)));
  const top = Math.ceil(max / step) * step;
  const inner = W - pad.l - pad.r;
  const bw = inner / Math.max(1, values.length);
  const y = (v: number) => pad.t + (height - pad.t - pad.b) * (1 - v / top);
  const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const ticks = [0, top / 2, top];
  // Label every few days so they don't crowd.
  const every = Math.ceil(values.length / 6);

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W; // into the chart's own units
    const i = Math.floor((x - pad.l) / bw);
    setActive(i >= 0 && i < values.length ? i : null);
  };

  // The card sits above the bar; near either edge it is held inside the chart.
  const cx = active === null ? 0 : ((pad.l + (active + 0.5) * bw) / W) * 100;
  const shift = cx < 14 ? "0%" : cx > 86 ? "-100%" : "-50%";

  return (
    <div ref={root} className="relative touch-pan-y" onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}>
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} className="block h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted-ink)">
              {t >= 1000 ? `${(t / 1000).toLocaleString("en-NG", { maximumFractionDigits: 1 })}k` : t.toLocaleString("en-NG")}
            </text>
          </g>
        ))}
        {active !== null ? <rect x={pad.l + active * bw} y={pad.t} width={bw} height={height - pad.t - pad.b} fill="rgba(76,176,74,.10)" /> : null}
        <g key={values.join(",")}>
          {values.map((v, i) => {
            const x = pad.l + i * bw + bw * 0.15;
            const isLast = i === values.length - 1;
            return (
              <g key={days[i]}>
                <rect
                  className="bar-grow"
                  x={x}
                  y={y(v)}
                  width={bw * 0.7}
                  height={Math.max(0, height - pad.b - y(v))}
                  rx={2}
                  style={{ fill: isLast ? "var(--forest)" : color, opacity: active === null || active === i ? 1 : 0.55, transition: "opacity 120ms", animationDelay: `${Math.min(i * 22, 700)}ms` }}
                />
                {i % every === 0 || isLast ? (
                  <text x={x + bw * 0.35} y={height - 6} textAnchor="middle" fontSize="11" fill="var(--muted-ink)">
                    {fmtDay(days[i])}
                  </text>
                ) : null}
              </g>
            );
          })}
        </g>
      </svg>
      {active !== null ? (
        <div
          className="pointer-events-none absolute z-10 rounded-[10px] bg-forest px-3 py-2 text-[13px] whitespace-nowrap text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,.5)]"
          style={{ left: `${cx}%`, top: `${(y(values[active]) / height) * 100}%`, transform: `translate(${shift}, calc(-100% - 8px))` }}
          role="status"
        >
          <b className="block">{fmtDay(days[active])}</b>
          <span className="tabular">
            {values[active].toLocaleString("en-NG")} {unit}
          </span>
        </div>
      ) : null}
    </div>
  );
}
