import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import eggs from "@/assets/landing/eggs.jpg";
import farmerTomatoes from "@/assets/landing/farmer-tomatoes.jpg";
import cattle from "@/assets/landing/kinds/cattle.jpg";
import crops from "@/assets/landing/kinds/crops.jpg";
import fish from "@/assets/landing/kinds/fish.jpg";
import mixed from "@/assets/landing/kinds/mixed.jpg";
import piggery from "@/assets/landing/kinds/piggery.jpg";
import poultry from "@/assets/landing/kinds/poultry.jpg";
import pepperFarmer from "@/assets/landing/pepper-farmer.jpg";
import tomatoHarvest from "@/assets/landing/tomato-harvest.jpg";
import { PhoneMock } from "@/components/site/mocks";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getSessionUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/app-config";
import { homeFor, requireFarm } from "@/lib/farm";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME}: farm records on your phone` },
  description: "Staff record stock, sales and work on their phones. Owners see the whole farm, live. For farms in Nigeria.",
};

const KINDS = [
  { label: "Poultry", photo: poultry },
  { label: "Fish", photo: fish },
  { label: "Crops", photo: crops },
  { label: "Pigs", photo: piggery },
  { label: "Cattle and goats", photo: cattle },
  { label: "Mixed farms", photo: mixed },
];

const OWNER_POINTS = ["Money in, money out, profit", "What is running low", "Who owes you", "What each worker did"];
const STAFF_POINTS = ["Stock in and out", "Sales and expenses", "Eggs, feed and vaccines", "Tasks done"];

const STEPS = [
  { n: "1", title: "Book a demo", body: "Tell us about your farm. It takes 2 minutes." },
  { n: "2", title: "We set it up", body: "Your name, your logo, your colours." },
  { n: "3", title: "Open your link", body: "Choose a password. Invite your staff." },
];

// Shared button looks. They step down a little when pressed.
const BTN = "inline-flex h-13 items-center rounded-full px-7 text-[16px] font-semibold transition-[transform,background-color] duration-200 ease-out active:scale-[0.97]";

export default async function Landing() {
  // Signed-in people go straight to their own screen.
  if (await getSessionUser()) {
    const { role } = await requireFarm();
    redirect(homeFor(role));
  }

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      {/* ------------------------------------------------------------------ Hero */}
      <section className="relative overflow-hidden bg-forest text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: "radial-gradient(60% 55% at 85% 35%, rgba(76,176,74,.28), transparent 70%), radial-gradient(40% 40% at 0% 100%, rgba(176,203,56,.14), transparent 70%)" }}
        />
        <SiteHeader />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-4 pt-8 pb-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14 lg:pb-28">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
            <p className="text-[14px] font-bold tracking-[0.14em] text-lime uppercase">For farms in Nigeria</p>
            <h1 className="mt-4 text-[44px] leading-[1.04] font-medium sm:text-[60px] lg:text-[68px]">Your farm records, on your phone.</h1>
            <p className="mt-6 max-w-[500px] text-[19px] leading-relaxed text-[#cfe0cc]">Staff record stock, sales and work in a few taps. You see everything, live.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/demo" className={`${BTN} bg-sun text-forest shadow-[0_10px_30px_-10px_rgba(255,201,84,.7)] hover:bg-[#ffd36e]`}>
                Book a demo
              </Link>
              <Link href="/login" className={`${BTN} border border-white/25 text-white hover:bg-white/10`}>
                Partner login
              </Link>
            </div>
            <p className="mt-8 text-[15px] text-[#b9cdb9]">Works on slow networks. No training needed.</p>
          </div>

          <div className="relative mx-auto w-full max-w-[520px] animate-in fade-in slide-in-from-bottom-6 duration-1000 ease-out lg:mx-0 lg:ml-auto">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] ring-1 ring-white/10 sm:aspect-[5/6]">
              <Image src={pepperFarmer} alt="A farmer walking through a field of ripe peppers" placeholder="blur" priority sizes="(min-width: 1024px) 520px, 100vw" className="object-cover object-[50%_68%]" fill />
              <div className="absolute inset-0 bg-gradient-to-t from-forest/60 via-transparent to-transparent" />
            </div>
            <PhoneMock className="absolute -bottom-10 -left-3 hidden scale-90 sm:block lg:-left-8 lg:scale-100 xl:-left-12" />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- Farm kinds */}
      <section aria-label="Kinds of farm" className="border-b bg-white">
        <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6">
          <ul className="grid grid-cols-3 gap-x-4 gap-y-7 sm:grid-cols-6">
            {KINDS.map(({ label, photo }) => (
              <li key={label} className="group flex flex-col items-center gap-3 text-center">
                <span className="relative block size-[88px] overflow-hidden rounded-full ring-2 ring-line sm:size-[104px]">
                  <Image src={photo} alt="" sizes="104px" className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]" fill />
                </span>
                <span className="text-[15px] leading-tight font-semibold text-forest">{label}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ----------------------------------------------- Owners and staff */}
      <section id="owners" className="scroll-mt-4">
        <div className="mx-auto grid max-w-[1200px] gap-5 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-24">
          <article className="group overflow-hidden rounded-[28px] border bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5">
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image src={farmerTomatoes} alt="A farmer holding fresh tomatoes in her field" placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" fill />
            </div>
            <div className="p-7">
              <h2 className="text-[32px] leading-tight text-forest">Owners</h2>
              <p className="mt-1 text-[18px] text-muted-foreground">See your whole farm.</p>
              <ul className="mt-5 grid gap-1.5 text-[16px]">
                {OWNER_POINTS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </article>

          <article id="staff" className="group scroll-mt-4 overflow-hidden rounded-[28px] border bg-white transition-transform duration-200 ease-out hover:-translate-y-0.5">
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image src={eggs} alt="A hand picking a fresh egg from stacked trays" placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover object-[50%_35%] transition-transform duration-500 ease-out group-hover:scale-[1.03]" fill />
            </div>
            <div className="p-7">
              <h2 className="text-[32px] leading-tight text-forest">Staff</h2>
              <p className="mt-1 text-[18px] text-muted-foreground">Big buttons. No training.</p>
              <ul className="mt-5 grid gap-1.5 text-[16px]">
                {STAFF_POINTS.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          </article>
        </div>
      </section>

      {/* -------------------------------------------------------- How it works */}
      <section id="how-it-works" className="scroll-mt-4 bg-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <h2 className="text-[40px] leading-tight text-forest sm:text-[48px]">Start in 3 steps.</h2>
            <ol className="mt-9 grid gap-7">
              {STEPS.map((s) => (
                <li key={s.n} className="flex gap-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-full bg-forest font-heading text-[20px] text-sun">{s.n}</span>
                  <div>
                    <h3 className="font-sans text-[20px] font-semibold text-forest">{s.title}</h3>
                    <p className="mt-0.5 text-[16px] text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/demo" className={`${BTN} mt-10 bg-forest text-white hover:bg-forest-2`}>
              Book a demo
            </Link>
          </div>
          <div className="group relative aspect-[4/3] overflow-hidden rounded-[28px]">
            <Image src={tomatoHarvest} alt="Farmers smiling beside baskets of tomatoes" placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" fill />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
