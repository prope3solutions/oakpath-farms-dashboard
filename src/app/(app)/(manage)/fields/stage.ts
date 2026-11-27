import type { PillTone } from "@/components/manage/ui";

export const STAGE = {
  growing: { label: "Growing", color: "#4CB04A", tone: "good" as PillTone },
  ready: { label: "Ready to harvest", color: "#FFC954", tone: "warn" as PillTone },
  fallow: { label: "Fallow", color: "#A9B5A0", tone: "mute" as PillTone },
  attention: { label: "Needs attention", color: "#D4503A", tone: "bad" as PillTone },
} as const;
export type Stage = keyof typeof STAGE;

/** Progress from planting to expected harvest, and days remaining. */
export function growth(plantedOn: string | null, harvestOn: string | null, today: string) {
  if (!harvestOn) return { pct: null, daysLeft: null };
  const t = Date.parse(today);
  const h = Date.parse(harvestOn);
  const daysLeft = Math.round((h - t) / 86400000);
  if (!plantedOn) return { pct: null, daysLeft };
  const p = Date.parse(plantedOn);
  const pct = h > p ? Math.max(0, Math.min(100, ((t - p) / (h - p)) * 100)) : 100;
  return { pct, daysLeft };
}
