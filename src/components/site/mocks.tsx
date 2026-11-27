import { Check, ClipboardCheck, HandCoins, PackageMinus, PackagePlus, Sprout, TriangleAlert, Wallet } from "lucide-react";

// Small drawings of the real app for the public site. The numbers are
// examples, marked as such, and never come from a real farm.

const WORKER_BUTTONS = [
  { label: "Take stock out", icon: PackageMinus },
  { label: "Add stock in", icon: PackagePlus },
  { label: "Record sale", icon: HandCoins },
  { label: "Record expense", icon: Wallet },
  { label: "Log task done", icon: ClipboardCheck },
];

/** The worker home screen inside a phone frame. */
export function PhoneMock({ className = "" }: { className?: string }) {
  return (
    <div className={`w-[230px] rounded-[34px] bg-[#0b1f14] p-[7px] shadow-[0_30px_60px_-20px_rgba(0,0,0,.55)] ring-1 ring-white/10 ${className}`} aria-hidden="true">
      <div className="overflow-hidden rounded-[28px] bg-canvas">
        <div className="bg-forest px-4 pt-5 pb-4 text-white">
          <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" />
          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-full bg-sun text-forest">
              <Sprout className="size-3.5" />
            </span>
            <span className="font-heading text-[15px]">Your farm</span>
          </div>
          <p className="mt-2.5 text-[12px] text-[#dcebd8]">Good morning, Musa</p>
        </div>
        <div className="grid gap-1.5 p-2.5">
          {WORKER_BUTTONS.map(({ label, icon: Icon }, i) => (
            <div key={label} className={`flex items-center gap-2.5 rounded-xl border bg-white px-2.5 py-2 ${i === 0 ? "border-leaf ring-2 ring-leaf/25" : ""}`}>
              <span className="grid size-7 place-items-center rounded-lg bg-tint text-forest">
                <Icon className="size-4" />
              </span>
              <span className="text-[12.5px] font-semibold text-ink">{label}</span>
            </div>
          ))}
          <div className="mt-1 flex items-center gap-2 rounded-xl bg-good-bg px-2.5 py-2 text-good">
            <span className="grid size-5 place-items-center rounded-full bg-good text-white">
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span className="text-[11.5px] leading-tight font-semibold">Saved. Layer mash: 40 bags left</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const TILES = [
  { label: "Revenue", value: "₦4.82M", tone: "border-l-leaf" },
  { label: "Expenses", value: "₦2.31M", tone: "border-l-sun" },
  { label: "Net profit", value: "₦2.51M", tone: "border-l-forest" },
];
const BARS = [42, 55, 48, 63, 58, 72, 66, 81, 77, 88, 84, 95];

/** The owner overview, shrunk. */
export function OverviewMock({ className = "" }: { className?: string }) {
  return (
    <div className={`rounded-2xl border bg-white p-4 shadow-[0_24px_48px_-28px_rgba(13,59,30,.5)] ${className}`} aria-hidden="true">
      <div className="flex items-center justify-between">
        <p className="font-heading text-lg text-forest">Overview</p>
        <span className="rounded-full bg-tint px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">30 days · example</span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {TILES.map((t) => (
          <div key={t.label} className={`rounded-lg border border-l-4 ${t.tone} px-2 py-2`}>
            <p className="text-[10.5px] text-muted-foreground">{t.label}</p>
            <p className="text-[15px] font-bold text-ink tabular-nums">{t.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex h-20 items-end gap-1.5 rounded-lg bg-canvas px-2 pt-2">
        {BARS.map((h, i) => (
          <span key={i} className={`flex-1 rounded-t-[3px] ${i === BARS.length - 1 ? "bg-forest" : "bg-leaf/70"}`} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="mt-3 grid gap-1.5">
        <p className="flex items-center gap-2 rounded-lg bg-bad-bg px-2.5 py-1.5 text-[11.5px] font-medium text-bad">
          <TriangleAlert className="size-3.5 shrink-0" /> Layer mash is running low (5 days left)
        </p>
        <p className="flex items-center gap-2 rounded-lg bg-warn-bg px-2.5 py-1.5 text-[11.5px] font-medium text-warn-ink">
          <TriangleAlert className="size-3.5 shrink-0" /> A customer owes ₦320,000, 9 days late
        </p>
      </div>
    </div>
  );
}

/** A farm's app header in its own colours. */
export function BrandedHeaderMock({ name, primary, accent }: { name: string; primary: string; accent: string }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-white shadow-sm" aria-hidden="true">
      <div className="flex items-center gap-2.5 px-3.5 py-3 text-white" style={{ background: primary }}>
        <span className="grid size-7 shrink-0 place-items-center rounded-full" style={{ background: accent, color: primary }}>
          <Sprout className="size-4" />
        </span>
        <span className="truncate font-heading text-[16px]">{name}</span>
      </div>
      <div className="grid gap-1.5 p-3">
        <div className="h-2 w-3/4 rounded-full bg-tint" />
        <div className="h-2 w-1/2 rounded-full bg-tint" />
        <span className="mt-1 h-6 w-20 rounded-md" style={{ background: primary }} />
      </div>
    </div>
  );
}
