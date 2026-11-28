// Simple bars for counts per day (eggs, deaths). Plain SVG like the other
// charts; each bar has a native tooltip. Scales to its box width.

export function CountBars({
  days,
  values,
  label,
  color = "var(--leaf)",
  height = 180,
}: {
  days: string[]; // YYYY-MM-DD
  values: number[];
  label: string;
  color?: string;
  height?: number;
}) {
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

  return (
    <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={label} className="block h-auto w-full">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--line)" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted-ink)">
            {t >= 1000 ? `${(t / 1000).toLocaleString("en-NG", { maximumFractionDigits: 1 })}k` : t.toLocaleString("en-NG")}
          </text>
        </g>
      ))}
      <g key={values.join(",")}>
      {values.map((v, i) => {
        const x = pad.l + i * bw + bw * 0.15;
        const isLast = i === values.length - 1;
        return (
          <g key={days[i]}>
            <rect className="bar-grow" x={x} y={y(v)} width={bw * 0.7} height={Math.max(0, height - pad.b - y(v))} rx={2} style={{ fill: isLast ? "var(--forest)" : color, animationDelay: `${Math.min(i * 22, 700)}ms` }}>
              <title>{`${fmtDay(days[i])}: ${v.toLocaleString("en-NG")}`}</title>
            </rect>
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
  );
}
