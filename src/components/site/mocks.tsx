import { LogoMark } from "@/components/logo-mark";

// A small drawing of the real worker screen for the public site. Plain words,
// no icons. The confirmation at the bottom plays a calm loop.

const WORKER_BUTTONS = ["Take stock out", "Add stock in", "Record sale", "Record expense", "Record animals"];

/** The calm "Saved" confirmation: ring, disc, tick that draws itself, and the word. */
function SavedConfirmation() {
  return (
    <div className="mt-1 flex items-center gap-3 rounded-xl bg-[#eef3e6] px-3 py-2.5">
      <span className="relative grid size-7 shrink-0 place-items-center">
        <span className="confirm-ring absolute inset-0 rounded-full bg-forest" />
        <svg viewBox="0 0 28 28" className="confirm-disc relative size-7" aria-hidden="true">
          <circle cx="14" cy="14" r="14" fill="var(--forest)" />
          <path className="confirm-tick" d="M8.5 14.5l3.8 3.8 7.4-8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="confirm-label text-[13px] font-semibold text-forest">Saved</span>
    </div>
  );
}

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
            <div key={label} className={`rounded-xl border bg-white px-3 py-2.5 ${i === 0 ? "border-forest/40" : ""}`}>
              <span className="text-[12.5px] font-semibold text-ink">{label}</span>
            </div>
          ))}
          <SavedConfirmation />
        </div>
      </div>
    </div>
  );
}
