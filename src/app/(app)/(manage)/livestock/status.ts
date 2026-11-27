import type { PillTone } from "@/components/manage/ui";

export const STATUS: Record<string, { label: string; tone: PillTone }> = {
  healthy: { label: "Healthy", tone: "good" },
  watch: { label: "Watch", tone: "warn" },
  attention: { label: "Needs attention", tone: "bad" },
};
