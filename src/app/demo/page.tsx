import type { Metadata } from "next";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { DemoForm } from "./demo-form";
import { FarmPhotos } from "./farm-photos";

export const metadata: Metadata = {
  title: "Book a demo",
  description: "Tell us about your farm. We set it up in your name and colours, then send you a link.",
};

const HOW = ["Tell us about your farm", "We set it up in your colours", "Set a password and log in"];

export default function DemoPage() {
  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <div className="relative bg-forest text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(50% 60% at 50% 20%, rgba(76,176,74,.25), transparent 70%)" }} />
        {/* Same sand texture as the landing page. */}
        <div aria-hidden="true" className="sand pointer-events-none absolute inset-0" />
        <SiteHeader />
        <div className="relative mx-auto grid max-w-[680px] gap-5 px-4 pt-2 pb-12 sm:px-6 lg:pb-16">
          <div className="grid items-center gap-6 sm:grid-cols-[1fr_120px]">
            <div>
              <p className="text-[13px] font-bold tracking-[0.16em] text-lime uppercase">Book a demo</p>
              <h1 className="mt-1 text-[32px] leading-[1.05] sm:text-[38px]">See how it fits your farm.</h1>
              <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[14px] text-[#cfe0cc]">
                {HOW.map((t, i) => (
                  <li key={t} className="flex items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-full border border-lime/50 text-[12px] font-semibold text-lime">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>
            </div>
            <FarmPhotos sizes="120px" className="hidden aspect-square rounded-2xl ring-1 ring-white/10 sm:block" />
          </div>
          <DemoForm />
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
