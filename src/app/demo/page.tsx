import type { Metadata } from "next";
import Image from "next/image";
import tomatoHarvest from "@/assets/landing/tomato-harvest.jpg";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { DemoForm } from "./demo-form";

export const metadata: Metadata = {
  title: "Book a demo",
  description: "Tell us about your farm. We set it up with your name and colours, and send you a link to get started.",
};

const STEPS = [
  { n: "01", title: "Tell us about your farm", body: "This takes about two minutes." },
  { n: "02", title: "We contact you personally", body: "On WhatsApp, by phone or by email, as you prefer." },
  { n: "03", title: "Get your link", body: "When your farm is ready, we send a link to set your password. Then you invite your staff." },
];

export default function DemoPage() {
  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <div className="relative overflow-hidden bg-forest text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(50% 60% at 20% 30%, rgba(76,176,74,.25), transparent 70%)" }} />
        <SiteHeader />
        <div className="relative mx-auto grid max-w-[1200px] gap-10 px-4 pt-6 pb-16 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-14 lg:pt-10 lg:pb-24">
          <div className="lg:sticky lg:top-8 lg:self-start">
            <p className="text-[13px] font-bold tracking-[0.16em] text-lime uppercase">Book a demo</p>
            <h1 className="mt-3 text-[42px] leading-[1.04] sm:text-[56px]">See how it fits your farm.</h1>
            <p className="mt-5 max-w-[460px] text-[17px] leading-relaxed text-[#cfe0cc]">
              A short walk through stock, sales, expenses and your team, set up around how your farm already works.
            </p>
            <ol className="mt-9 grid gap-6">
              {STEPS.map((s) => (
                <li key={s.n} className="flex gap-4">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-lime/40 font-heading text-[16px] text-lime">{s.n}</span>
                  <div>
                    <p className="text-[17px] font-semibold">{s.title}</p>
                    <p className="mt-0.5 text-[15px] text-[#b9cdb9]">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="relative mt-10 hidden aspect-[16/10] overflow-hidden rounded-[24px] ring-1 ring-white/10 lg:block">
              <Image src={tomatoHarvest} alt="Farmers with baskets of freshly harvested tomatoes" placeholder="blur" sizes="460px" className="object-cover" fill />
            </div>
          </div>
          <DemoForm />
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
