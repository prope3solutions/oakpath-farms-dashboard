// Port of the mockup's spark(): a tiny trend line under a KPI value.
export function Sparkline({ values, color, width = 120, height = 30, className = "mt-2.5" }: { values: number[]; color: string; width?: number; height?: number; className?: string }) {
  if (values.length < 2) return null;
  const mn = Math.min(...values);
  const mx = Math.max(...values);
  const r = mx - mn || 1;
  const pts = values.map((y, i) => [(i / (values.length - 1)) * (width - 6) + 3, height - 4 - ((y - mn) / r) * (height - 9)]);
  const last = pts[pts.length - 1];
  return (
    // Keyed by its values, so a new range draws the line again.
    <svg key={values.join(",")} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" className={`${className} block shrink-0`}>
      <path className="line-draw" pathLength={1} d={`M${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join("L")}`} fill="none" style={{ stroke: color }} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      <circle className="dot-pop" cx={last[0]} cy={last[1]} r={3.2} style={{ fill: color }} />
    </svg>
  );
}
