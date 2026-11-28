"use client";

import { useEffect, useRef, useState } from "react";
import { axisFmt, naira } from "@/lib/money";

// Port of the mockup's drawBars(): plain SVG grouped bars with a hover /
// tap tooltip. No chart library. Values are in kobo.

export type Series = { name: string; color: string; values: number[] };

function niceScale(max: number) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(max, 1) / 4)));
  for (const m of [1, 2, 2.5, 5, 10]) {
    const step = m * p;
    if (Math.ceil(max / step) <= 5) return { step, n: Math.max(1, Math.ceil(max / step)) };
  }
  return { step: max / 4, n: 4 };
}

export function BarChart({ labels, series, height = 270, label, profitRow = false }: { labels: string[]; series: Series[]; height?: number; label: string; profitRow?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  // On a phone the card stays after the finger lifts; tapping anywhere else closes it.
  useEffect(() => {
    if (active === null) return;
    const away = (ev: PointerEvent) => {
      if (!box.current?.contains(ev.target as Node)) setActive(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [active]);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const W = width ?? 0;
  const m = { t: 12, r: 10, b: 26, l: 46 };
  const iw = W - m.l - m.r;
  const ih = height - m.t - m.b;
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const sc = niceScale(max);
  const top = sc.step * sc.n;
  const band = labels.length ? iw / labels.length : iw;
  const bw = Math.min(20, band * 0.32);
  const skip = Math.max(1, Math.ceil((labels.length * 50) / Math.max(iw, 1)));

  const pick = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const i = Math.floor((clientX - r.left - m.l) / band);
    setActive(i >= 0 && i < labels.length ? i : null);
  };

  const tipLeft = active === null ? 0 : (() => {
    const cx = m.l + band * active + band / 2;
    return cx + 14 + 190 > W ? Math.max(4, cx - 190 - 14) : cx + 14;
  })();

  return (
    <div ref={box} className="relative" style={{ height }}>
      {width ? (
        <svg
          width={W}
          height={height}
          role="img"
          aria-label={label}
          className="block touch-pan-y overflow-visible"
          onPointerMove={(e) => pick(e.clientX)}
          onPointerDown={(e) => pick(e.clientX)}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        >
          {Array.from({ length: sc.n + 1 }, (_, i) => {
            const y = m.t + ih - (ih * i) / sc.n;
            return (
              <g key={i}>
                <line x1={m.l} x2={W - m.r} y1={y} y2={y} stroke="var(--line)" />
                <text x={m.l - 8} y={y + 4} textAnchor="end" className="fill-muted-foreground text-[11.5px] tabular">
                  {axisFmt(sc.step * i)}
                </text>
              </g>
            );
          })}
          {labels.map((l, i) =>
            i % skip === (labels.length - 1) % skip ? (
              <text key={i} x={m.l + band * i + band / 2} y={height - 7} textAnchor="middle" className="fill-muted-foreground text-[11.5px]">
                {l}
              </text>
            ) : null,
          )}
          {active !== null ? <rect x={m.l + band * active} y={m.t} width={band} height={ih} fill="rgba(76,176,74,.10)" /> : null}
          {/* Keyed by the data, so switching the range makes the bars grow up again, left to right. */}
          <g key={`${labels.length}:${series.map((s) => s.values.join(",")).join("|")}`}>
            {labels.map((_, i) => {
              const cx = m.l + band * i + band / 2;
              return series.map((s, j) => {
                const bh = (ih * s.values[i]) / top;
                const x = cx + (j - (series.length - 1) / 2) * (bw + 3) - bw / 2;
                return (
                  <rect
                    key={`${i}-${j}`}
                    className="bar-grow"
                    style={{ animationDelay: `${Math.min(i * (900 / Math.max(labels.length, 1)), 900) + j * 40}ms` }}
                    x={x}
                    y={m.t + ih - bh}
                    width={bw}
                    height={Math.max(bh, 0)}
                    rx={3}
                    fill={s.color}
                  />
                );
              });
            })}
          </g>
        </svg>
      ) : null}
      {active !== null && width ? (
        <div
          className="pointer-events-none absolute z-10 flex w-[190px] flex-col gap-1 rounded-[10px] bg-forest px-3 py-2 text-[13px] whitespace-nowrap text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,.5)]"
          style={{ left: tipLeft, top: m.t }}
        >
          <b>{labels[active]}</b>
          {series.map((s) => (
            <span key={s.name} className="flex items-center">
              <i className="mr-1.5 inline-block size-2 rounded-[2px]" style={{ background: s.color }} />
              {s.name}
              <em className="ml-auto pl-2 font-bold not-italic tabular">{naira(s.values[active])}</em>
            </span>
          ))}
          {profitRow && series.length === 2 ? (
            <span className="flex">
              Profit<em className="ml-auto pl-2 font-bold not-italic tabular">{naira(series[0].values[active] - series[1].values[active])}</em>
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
