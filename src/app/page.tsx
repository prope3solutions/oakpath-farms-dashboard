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
import marketVendor from "@/assets/landing/market-vendor.jpg";
import plantation from "@/assets/landing/plantation.jpg";
import stockBags from "@/assets/landing/stock-bags.jpg";
import tomatoHarvest from "@/assets/landing/tomato-harvest.jpg";
import { Faq } from "@/components/site/faq";
import { HistoryMock } from "@/components/site/history-mock";
import { LogoMark } from "@/components/logo-mark";
import { KindsMarquee } from "@/components/site/kinds-marquee";
import { PhotoStack, type StackCard } from "@/components/site/photo-stack";
import { PhoneMock } from "@/components/site/mocks";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getSessionUser } from "@/lib/auth";
import { APP_LOGO_SHARP, APP_NAME } from "@/lib/app-config";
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

// What the platform does: one bold line per photo, and the photo shows that thing.
const CARDS: StackCard[] = [
  { photo: stockBags, alt: "Sacks of grain stacked in a market", line: "Know your stock.", position: "50% 55%" },
  { photo: marketVendor, alt: "A smiling vendor selling fresh peppers at a market", line: "Track every sale.", position: "50% 30%" },
  { photo: eggs, alt: "A hand picking a fresh egg from stacked trays", line: "Log eggs and vaccines.", position: "50% 35%" },
  { photo: farmerTomatoes, alt: "A farmer holding fresh tomatoes in her field", line: "See what each worker did." },
];

const OWNER_POINTS = ["Money in, money out, profit", "Stock running low", "Who owes you", "What each worker did"];
const STAFF_POINTS = ["Big buttons, plain words", "Works on slow networks", "Never saves twice", "Sees only their own work"];

const FEATURES = [
  { term: "Stock", text: "every bag in and out" },
  { term: "Sales", text: "who paid, who owes" },
  { term: "Expenses", text: "where the money goes" },
  { term: "Animals", text: "eggs, deaths, vaccines" },
  { term: "Fields", text: "planting to harvest" },
  { term: "Salaries", text: "tick paid each month" },
  { term: "Team", text: "who did what" },
  { term: "Photos", text: "receipts and sick animals" },
];

const SAFE_POINTS = ["Every change shows who and when", "Mistakes are undone, never erased", "Each farm's records are private"];

const STEPS = [
  { n: "1", title: "Tell us about your farm", body: "Under a minute." },
  { n: "2", title: "We set it up", body: "Your name, logo and colours." },
  { n: "3", title: "Open your link", body: "Choose a password. Add your staff." },
];

const FAQ = [
  { q: "Do my staff need training?", a: "No. They get five big buttons with plain words." },
  { q: "What if the network is bad?", a: "Pages are small and load fast. Tapping Save twice never saves twice." },
  { q: "How much does it cost?", a: "We agree a price with you on the demo call." },
];

// Shared button look: steps down a little when pressed.
const BTN = "inline-flex h-13 items-center rounded-full px-7 text-[16px] font-semibold transition-[transform,background-color] duration-200 ease-out active:scale-[0.97]";

function Bullets({ items, tone = "dark" }: { items: string[]; tone?: "dark" | "light" }) {
  return (
    <ul className="grid gap-2.5 text-[17px]">
      {items.map((t) => (
        <li key={t} className="flex gap-3">
          <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-sun" />
          <span className={tone === "light" ? "text-white" : "text-ink"}>{t}</span>
        </li>
      ))}
    </ul>
  );
}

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
        {/* Green with soft glows and a sand texture at the back. No photo behind the photos. */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{ background: "radial-gradient(60% 55% at 85% 35%, rgba(76,176,74,.30), transparent 70%), radial-gradient(45% 45% at 0% 100%, rgba(176,203,56,.16), transparent 70%)" }}
        />
        <div aria-hidden="true" className="sand absolute inset-0" />
        <SiteHeader />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-8 px-4 pt-4 pb-10 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:pt-6 lg:pb-14">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
            <p className="text-[14px] font-bold tracking-[0.14em] text-lime uppercase">For farms in Nigeria</p>
            <h1 className="mt-4 text-[44px] leading-[1.04] font-medium sm:text-[60px] lg:text-[68px]">Your farm records, on your phone.</h1>
            <p className="mt-6 max-w-[500px] text-[19px] leading-relaxed text-[#d7e6d3]">Staff record stock, sales and work in a few taps. You see everything, live.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/demo" className={`${BTN} bg-sun text-forest shadow-[0_10px_30px_-10px_rgba(255,201,84,.7)] hover:bg-[#ffd36e]`}>
                Book a demo
              </Link>
              <Link href="/login" className={`${BTN} border border-white/30 text-white hover:bg-white/10`}>
                Partner login
              </Link>
            </div>
            <p className="mt-8 text-[15px] text-[#c4d6c1]">Works on slow networks. No training needed.</p>
          </div>

          <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 ease-out lg:ml-auto lg:w-full lg:max-w-[540px]">
            <PhotoStack cards={CARDS} />
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- Farm kinds */}
      <section className="border-b bg-white py-10">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center gap-6 lg:flex-row lg:gap-0">
          <h2 className="shrink-0 px-4 text-center font-heading text-[30px] leading-tight font-semibold text-forest sm:px-6 lg:w-[300px] lg:pl-10 lg:text-left lg:text-[34px]">
            For all farm types
          </h2>
          <div className="w-full min-w-0 lg:flex-1">
            <KindsMarquee kinds={KINDS} />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Owners */}
      <section id="owners" className="scroll-mt-4">
        <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 lg:py-24">
          <div className="relative overflow-hidden rounded-[32px] bg-forest text-white">
            <Image src={plantation} alt="" aria-hidden="true" placeholder="blur" sizes="(min-width: 1200px) 1200px, 100vw" className="object-cover object-[50%_60%]" fill />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-forest/92 via-forest/75 to-forest/45" />
            <div className="relative grid gap-10 p-7 sm:p-12 lg:grid-cols-[1fr_0.9fr] lg:items-center">
              <div>
                <p className="text-[14px] font-bold tracking-[0.14em] text-lime uppercase">For owners</p>
                <h2 className="mt-3 text-[38px] leading-[1.08] sm:text-[48px]">See your farm without being there.</h2>
                <div className="mt-8">
                  <Bullets items={OWNER_POINTS} tone="light" />
                </div>
              </div>

              {/* Calm numbers: cream, sun and white only. */}
              <div className="rounded-[24px] bg-white/10 p-6 ring-1 ring-white/20 backdrop-blur-md sm:p-8">
                <p className="text-[13px] font-semibold tracking-wide text-white/70 uppercase">Last 30 days · example</p>
                <dl className="mt-5 grid gap-5 min-[480px]:grid-cols-3 min-[480px]:gap-4">
                  {[
                    ["Money in", "₦4.82M", false],
                    ["Money out", "₦2.31M", false],
                    ["Profit", "₦2.51M", true],
                  ].map(([k, v, hot]) => (
                    <div key={String(k)} className="flex items-baseline justify-between gap-4 min-[480px]:block">
                      <dt className="text-[13px] text-white/70">{k}</dt>
                      <dd className={`font-heading text-[30px] leading-none font-semibold tabular-nums min-[480px]:mt-1 sm:text-[34px] ${hot ? "text-sun" : "text-white"}`}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div aria-hidden="true" className="mt-7 flex h-24 items-end gap-1.5">
                  {[42, 55, 48, 63, 58, 72, 66, 81, 77, 88, 84, 95].map((h, i, a) => (
                    <span key={i} className={`flex-1 rounded-t-[3px] ${i === a.length - 1 ? "bg-sun" : "bg-white/45"}`} style={{ height: `${h}%` }} />
                  ))}
                </div>
                <p className="mt-6 text-[15px] text-white/85">Layer mash: 5 days left. One customer owes ₦320,000.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- Staff */}
      <section id="staff" className="scroll-mt-4 bg-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="text-[14px] font-bold tracking-[0.14em] text-leaf uppercase">For staff</p>
            <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">Five big buttons. Nothing to learn.</h2>
            <div className="mt-8">
              <Bullets items={STAFF_POINTS} />
            </div>
          </div>
          <div className="group relative mx-auto w-full max-w-[520px]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px]">
              <Image src={eggs} alt="A hand picking a fresh egg from stacked trays" placeholder="blur" sizes="(min-width: 1024px) 520px, 100vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]" fill />
            </div>
            <PhoneMock className="absolute -bottom-8 left-1/2 -translate-x-1/2 sm:right-[-20px] sm:left-auto sm:translate-x-0" />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- What it does */}
      <section className="pt-28 pb-20 lg:pb-24">
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_auto] lg:gap-20">
          <div className="order-last lg:order-first">
            <h2 className="text-[38px] leading-[1.08] text-forest sm:text-[48px]">One app for the whole farm.</h2>
            <ul className="mt-10 grid gap-x-12 gap-y-4 text-[18px] sm:grid-cols-2">
              {FEATURES.map((f, i) => (
                // Phones show the first four; larger screens show all eight.
                <li key={f.term} className={`gap-3 border-b border-line pb-4 ${i < 4 ? "flex" : "hidden sm:flex"}`}>
                  <span aria-hidden="true" className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-leaf" />
                  <span>
                    <b className="font-semibold text-forest">{f.term}</b>
                    <span className="text-muted-foreground"> · {f.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {/* The Oak Path mark, as supplied, still. 200px is the file's own size, so it stays sharp. */}
          <div className="relative mx-auto grid place-items-center lg:mx-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={APP_LOGO_SHARP} alt="Oak Path Farms logo" width={200} height={198} className="relative size-[150px] object-contain lg:size-[200px]" />
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Safety */}
      <section className="relative isolate overflow-hidden bg-forest text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10"
          style={{ background: "radial-gradient(55% 70% at 100% 0%, rgba(76,176,74,.28), transparent 70%), radial-gradient(40% 50% at 0% 100%, rgba(176,203,56,.14), transparent 70%)" }}
        />
        <div aria-hidden="true" className="sand absolute inset-0 -z-10" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={APP_LOGO_SHARP} alt="" aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-24 -z-10 size-[460px] object-contain opacity-[0.06]" />
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:py-28">
          <div>
            <p className="text-[14px] font-bold tracking-[0.14em] text-lime uppercase">Always in order</p>
            <h2 className="mt-3 text-[38px] leading-[1.08] sm:text-[52px]">Nothing changes in secret.</h2>
            <div className="mt-8">
              <Bullets items={SAFE_POINTS} tone="light" />
            </div>
          </div>
          <HistoryMock />
        </div>
      </section>

      {/* -------------------------------------------------------- How it works */}
      <section id="how-it-works" className="scroll-mt-4 bg-white">
        <div className="mx-auto max-w-[1200px] px-4 pt-20 pb-12 sm:px-6 lg:pt-24 lg:pb-14">
          {/* The photo is as tall as the text beside it, and not wider than it needs to be. */}
          <div className="grid gap-12 lg:grid-cols-[1fr_0.72fr] lg:items-stretch">
            <div>
              <h2 className="text-[38px] leading-[1.08] text-forest sm:text-[48px]">Set up in under a minute.</h2>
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
            </div>
            <div className="group relative hidden overflow-hidden rounded-[28px] lg:block">
              <Image src={tomatoHarvest} alt="Farmers smiling beside baskets of tomatoes" placeholder="blur" sizes="(min-width: 1024px) 480px, 100vw" className="object-cover object-[50%_35%] transition-transform duration-500 ease-out group-hover:scale-[1.03]" fill />
            </div>
          </div>

          <div className="mt-12 flex justify-center">
            <Link
              href="/demo"
              className="group/btn inline-flex h-[68px] items-center gap-4 rounded-full bg-forest py-2 pr-9 pl-2 text-[18px] font-semibold text-white shadow-[0_18px_36px_-14px_rgba(13,59,30,.7)] ring-1 ring-forest-2 transition-[transform,box-shadow,background-color] duration-200 ease-out hover:-translate-y-0.5 hover:bg-forest-2 hover:shadow-[0_22px_40px_-14px_rgba(13,59,30,.75)] active:scale-[0.97]"
            >
              {/* A round badge on the left: the farm photo on phones, the Oak Path logo from laptops up. */}
              <span className="relative grid size-[52px] shrink-0 place-items-center overflow-hidden rounded-full bg-white ring-2 ring-sun/70">
                <span className="absolute inset-0 lg:hidden">
                  <Image src={tomatoHarvest} alt="" aria-hidden="true" sizes="52px" className="object-cover object-[50%_30%]" fill />
                </span>
                <LogoMark size={34} className="hidden lg:block" />
              </span>
              Book a demo
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------- FAQ */}
      <section id="faq" className="scroll-mt-4">
        <div className="mx-auto max-w-[820px] px-4 py-20 sm:px-6 lg:py-24">
          <h2 className="text-[38px] leading-[1.08] text-forest sm:text-[48px]">What you need to know</h2>
          <div className="mt-8">
            <Faq items={FAQ} />
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
