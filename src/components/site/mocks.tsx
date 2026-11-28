import { LogoMark } from "@/components/logo-mark";

// Small drawings of the real app for the public site. The numbers are
// examples, marked as such, and never come from a real farm. No icons: plain
// words only.

const WORKER_BUTTONS = ["Take stock out", "Add stock in", "Record sale", "Record expense", "Record animals"];

/** The worker home screen inside a phone frame. */
export function PhoneMock({ className = "" }: { className?: string }) {
  return (
    <div className={`w-[230px] rounded-[34px] bg-[#0b1f14] p-[7px] shadow-[0_30px_60px_-20px_rgba(0,0,0,.55)] ring-1 ring-white/10 ${className}`} aria-hidden="true">
      <div className="overflow-hidden rounded-[28px] bg-canvas">
        <div className="bg-forest px-4 pt-5 pb-4 text-white">
          <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-white/15" />
          <div className="flex items-center gap-2">
            <LogoMark size={24} />
            <span className="font-heading text-[15px]">Your farm</span>
          </div>
          <p className="mt-2.5 text-[12px] text-[#dcebd8]">Good morning, Musa</p>
        </div>
        <div className="grid gap-1.5 p-2.5">
          {WORKER_BUTTONS.map((label, i) => (
            <div key={label} className={`rounded-xl border bg-white px-3 py-2.5 ${i === 0 ? "border-leaf ring-2 ring-leaf/25" : ""}`}>
              <span className="text-[12.5px] font-semibold text-ink">{label}</span>
            </div>
          ))}
          <div className="mt-1 flex items-center gap-2 rounded-xl bg-good-bg px-3 py-2.5 text-good">
            <span className="size-2.5 shrink-0 rounded-full bg-good" />
            <span className="text-[11.5px] leading-tight font-semibold">Saved. Layer mash: 40 bags left</span>
          </div>
        </div>
      </div>
    </div>
  );
}
