// Date ranges for the overview (same choices as the mockup), worked out in
// the farm's own timezone. Dates are plain YYYY-MM-DD strings, which is what
// the SQL functions take.

export const RANGE_KEYS = ["7d", "30d", "90d", "12m"] as const;
export type RangeKey = (typeof RANGE_KEYS)[number];

export type Period = {
  key: RangeKey;
  name: string; // "Last 30 days"
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  step: string; // Postgres interval for chart buckets
};

export function parseRange(v: unknown): RangeKey {
  return RANGE_KEYS.includes(v as RangeKey) ? (v as RangeKey) : "30d";
}

export function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
}

function shift(iso: string, { days = 0, months = 0 }: { days?: number; months?: number }): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (months) d.setUTCMonth(d.getUTCMonth() + months, 1);
  if (days) d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function periodFor(key: RangeKey, today: string): Period {
  switch (key) {
    case "7d":
      return { key, name: "Last 7 days", from: shift(today, { days: -6 }), to: today, prevFrom: shift(today, { days: -13 }), prevTo: shift(today, { days: -7 }), step: "1 day" };
    case "30d":
      return { key, name: "Last 30 days", from: shift(today, { days: -29 }), to: today, prevFrom: shift(today, { days: -59 }), prevTo: shift(today, { days: -30 }), step: "3 days" };
    case "90d":
      return { key, name: "Last 90 days", from: shift(today, { days: -90 }), to: today, prevFrom: shift(today, { days: -181 }), prevTo: shift(today, { days: -91 }), step: "7 days" };
    case "12m": {
      const from = shift(`${today.slice(0, 7)}-01`, { months: -11 });
      const prevFrom = shift(from, { months: -12 });
      return { key, name: "Last 12 months", from, to: today, prevFrom, prevTo: shift(from, { days: -1 }), step: "1 month" };
    }
  }
}

/** Chart label for a bucket starting on `iso`. */
export function bucketLabel(key: RangeKey, iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  if (key === "7d") return d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  if (key === "12m") return d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/**
 * "2026-11-27" + "14:30" in the farm's timezone -> UTC ISO string.
 * Works for any IANA zone (Lagos has no daylight saving, but others do).
 */
export function zonedToUtc(date: string, time: string, timezone: string): string {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = (time || "09:00").split(":").map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
      .formatToParts(new Date(guess))
      .map((p) => [p.type, p.value]),
  );
  const asZoned = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute));
  return new Date(guess - (asZoned - guess)).toISOString();
}

/** The Monday of the week containing `iso` (weeks run Monday to Sunday). */
export function weekStart(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  const back = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

/** `iso` plus `days` (negative to go back). */
export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "27 Nov" style short date. */
export function shortDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}
