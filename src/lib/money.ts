// Money is stored as integer kobo (1 naira = 100 kobo). Never use floats for
// stored amounts. These helpers are ported from the mockup's naira() and
// compact(), but take kobo.

const NGN = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 });

/** ₦1,234,567 (rounded to the whole naira). */
export function naira(kobo: number): string {
  const n = Math.round(kobo / 100);
  return (n < 0 ? "-₦" : "₦") + NGN.format(Math.abs(n));
}

/** ₦1.23M, ₦480k, ₦950. For tiles and chart labels. */
export function compact(kobo: number): string {
  const n = kobo / 100;
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1e6) return `${sign}₦${(a / 1e6).toFixed(2)}M`;
  if (a >= 1e3) return `${sign}₦${Math.round(a / 1e3)}k`;
  return `${sign}₦${Math.round(a)}`;
}

/** Axis labels without the currency sign: 1.2M, 480k, 950. */
export function axisFmt(kobo: number): string {
  const n = kobo / 100;
  if (n >= 1e6) return `${+(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${+(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
}

/**
 * Turns what someone typed ("4,800", "₦4800.50", " 12 000 ") into kobo.
 * Returns null when it is not a usable amount.
 */
export function parseNairaToKobo(input: string): number | null {
  const cleaned = input.replace(/[₦,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const [whole, frac = ""] = cleaned.split(".");
  const kobo = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return Number.isSafeInteger(kobo) ? kobo : null;
}

/** Quantities: 1,800 or 7.9, never trailing zeros. */
export function qty(n: number): string {
  return new Intl.NumberFormat("en-NG", { maximumFractionDigits: 3 }).format(n);
}

/** "3 × 25 kg bags" when the unit starts with a number, else "3 litres". */
export function withUnit(n: number, unit: string): string {
  return /^\d/.test(unit.trim()) ? `${qty(n)} × ${unit}` : `${qty(n)} ${unit}`.trim();
}
