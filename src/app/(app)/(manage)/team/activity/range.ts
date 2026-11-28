export const RANGES = [
  ["today", "Today", 0],
  ["7d", "7 days", 6],
  ["30d", "30 days", 29],
] as const;
export type ActivityRange = (typeof RANGES)[number][0];

export function parseActivityRange(v: unknown): ActivityRange {
  return RANGES.some((r) => r[0] === v) ? (v as ActivityRange) : "7d";
}

/** Farm-local dates covered by a range, ending today. */
export function rangeDates(range: ActivityRange, today: string) {
  const back = RANGES.find((r) => r[0] === range)?.[2] ?? 6;
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - back * 86400000).toISOString().slice(0, 10);
  return { from, to: today };
}
