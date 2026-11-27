import { ArrowRight, Beef, Check, ChevronDown, Egg, Fish, Lock, PiggyBank, ShieldCheck, Signal, Smartphone, Sprout, Wheat } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import eggs from "@/assets/landing/eggs.jpg";
import farmerTomatoes from "@/assets/landing/farmer-tomatoes.jpg";
import okraMarket from "@/assets/landing/okra-market.jpg";
import pepperFarmer from "@/assets/landing/pepper-farmer.jpg";
import riceField from "@/assets/landing/rice-field.jpg";
import tomatoHarvest from "@/assets/landing/tomato-harvest.jpg";
import { BrandedHeaderMock, OverviewMock, PhoneMock } from "@/components/site/mocks";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getSessionUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/app-config";
import { COLOUR_PAIRS } from "@/lib/farm-request";
import { homeFor, requireFarm } from "@/lib/farm";

export const metadata: Metadata = {
  title: { absolute: `${APP_NAME}: farm records for Nigerian farms` },
  description: "Staff record stock, sales and daily work on their phones. Owners see the whole farm, live. Built for poultry, fish, crops and mixed farms in Nigeria.",
};

const KINDS = [
  { label: "Poultry", icon: Egg },
  { label: "Fish ponds", icon: Fish },
  { label: "Crops", icon: Wheat },
  { label: "Piggery", icon: PiggyBank },
  { label: "Cattle and goats", icon: Beef },
  { label: "Mixed farms", icon: Sprout },
];

const FEATURES = [
  { title: "Stock you can trust", body: "Every bag of feed in and out is recorded with a name and a time. Stock is the sum of that history, so nobody can quietly change a number." },
  { title: "Sales and who owes you", body: "Record each sale in seconds. Unpaid orders are flagged the day they go late." },
  { title: "Where the money goes", body: "Feed, labour, diesel, vet. See spending by category for the week, the month or the year." },
  { title: "Fields from planting to harvest", body: "Every plot with its crop, stage and days to harvest. Problems show up on your dashboard." },
  { title: "Pens, ponds and batches", body: "Head counts with their full history, so losses are never a surprise." },
  { title: "Tasks and your team", body: "Give tasks to staff, see them ticked off, and know who did what and when." },
];

const COMING = ["Daily egg and mortality records", "Vaccination schedules", "Photos on every record"];

const STEPS = [
  { n: "01", title: "Book a demo", body: "Tell us about your farm: what you run, how many staff, your colours. It takes two minutes." },
  { n: "02", title: "We set up your farm", body: "We create your farm with your name and colours, then call you to walk through it." },
  { n: "03", title: "You get your link", body: "Open it, choose a password, and invite your staff with a link on WhatsApp." },
];

const FAQ = [
  { q: "Do my staff need training?", a: "No. Staff get five big buttons with plain words. If they can send a WhatsApp message, they can use it." },
  { q: "What phones does it work on?", a: "Any Android phone or iPhone with a browser. It installs on the home screen like an app. No app store needed." },
  { q: "What if the network is bad?", a: "Pages are small and load fast on 3G. Tapping Save twice never saves twice. A full offline mode is coming." },
  { q: "Can my staff see how much money the farm makes?", a: "No. Staff only see what they recorded themselves. Totals, profit and reports are for owners and managers." },
  { q: "Who can see my farm's records?", a: "Only the people you invite. Every farm is locked off from every other farm, and nothing is ever deleted for good." },
  { q: "How much does it cost?", a: "It depends on the size of your farm. We agree a plan with you on the demo call." },
];

function Eyebrow({ children, tone = "dark" }: { children: React.ReactNode; tone?: "dark" | "light" }) {
  return <p className={`text-[13px] font-bold tracking-[0.16em] uppercase ${tone === "light" ? "text-lime" : "text-leaf"}`}>{children}</p>;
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
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 55% at 85% 35%, rgba(76,176,74,.28), transparent 70%), radial-gradient(40% 40% at 0% 100%, rgba(176,203,56,.14), transparent 70%)",
          }}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(rgba(255,255,255,.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.6)_1px,transparent_1px)] [background-size:56px_56px]" />
        <SiteHeader />

        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-4 pt-8 pb-20 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:pt-14 lg:pb-28">
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <Eyebrow tone="light">Built for Nigerian farms</Eyebrow>
            <h1 className="mt-4 text-[44px] leading-[1.02] font-medium tracking-[-0.01em] sm:text-[60px] lg:text-[72px]">
              Every egg, bag and naira, <em className="text-lime not-italic sm:italic">accounted for.</em>
            </h1>
            <p className="mt-6 max-w-[540px] text-[18px] leading-relaxed text-[#cfe0cc]">
              Your staff record stock, sales and daily work on their phones in a few taps. You see the whole farm, live, from anywhere.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/demo" className="inline-flex h-13 items-center gap-2 rounded-full bg-sun px-7 text-[16px] font-semibold text-forest shadow-[0_10px_30px_-10px_rgba(255,201,84,.7)] transition-transform hover:-translate-y-0.5">
                Book a demo <ArrowRight className="size-4" />
              </Link>
              <Link href="/login" className="inline-flex h-13 items-center rounded-full border border-white/25 px-7 text-[16px] font-semibold text-white transition-colors hover:bg-white/10">
                Partner login
              </Link>
            </div>
            <ul className="mt-9 flex flex-col gap-2.5 text-[15px] text-[#cfe0cc] sm:flex-row sm:flex-wrap sm:gap-x-6">
              {[
                { icon: Signal, t: "Works on slow networks" },
                { icon: Smartphone, t: "Staff need no training" },
                { icon: ShieldCheck, t: "Your name, your colours" },
              ].map(({ icon: Icon, t }) => (
                <li key={t} className="flex items-center gap-2">
                  <Icon className="size-4 shrink-0 text-lime" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-[520px] animate-in fade-in slide-in-from-bottom-6 duration-1000 lg:mx-0 lg:ml-auto">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] ring-1 ring-white/10 sm:aspect-[5/6]">
              <Image src={pepperFarmer} alt="A farmer walking through a field of ripe peppers" placeholder="blur" priority sizes="(min-width: 1024px) 520px, 100vw" className="object-cover object-[50%_68%]" fill />
              <div className="absolute inset-0 bg-gradient-to-t from-forest/70 via-transparent to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 flex items-center gap-3 rounded-2xl bg-white/12 px-4 py-3 backdrop-blur-md sm:left-auto sm:max-w-[250px]">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lime text-forest">
                  <Check className="size-5" strokeWidth={3} />
                </span>
                <p className="text-[13.5px] leading-snug">
                  <b className="block text-white">Harvest logged</b>
                  <span className="text-[#dcebd8]">Field B2, pepper. 14 baskets.</span>
                </p>
              </div>
            </div>
            <PhoneMock className="absolute -bottom-10 -left-3 hidden scale-90 sm:block lg:-left-8 lg:scale-100 xl:-left-12" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Farm kinds */}
      <section aria-label="Farms we support" className="border-b bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center gap-5 px-4 py-8 sm:px-6 lg:flex-row lg:justify-between">
          <p className="text-center text-[15px] font-medium text-muted-foreground lg:text-left">For every kind of farm</p>
          <ul className="flex flex-wrap justify-center gap-2.5">
            {KINDS.map(({ label, icon: Icon }) => (
              <li key={label} className="flex items-center gap-2 rounded-full border bg-canvas px-4 py-2 text-[14.5px] font-semibold text-forest">
                <Icon className="size-4 text-leaf" /> {label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* --------------------------------------------------------------- Owners */}
      <section id="owners" className="scroll-mt-4">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
          <div className="relative order-2 lg:order-1">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[28px]">
              <Image src={farmerTomatoes} alt="A smiling farmer holding fresh tomatoes in her field" placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" fill />
            </div>
            <OverviewMock className="relative -mt-24 ml-auto w-[88%] sm:w-[78%]" />
          </div>
          <div className="order-1 lg:order-2">
            <Eyebrow>For owners and managers</Eyebrow>
            <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">Know how the farm is doing without driving there.</h2>
            <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-muted-foreground">
              Money in, money out and profit, for any week, month or year. The things that need you today are at the top: stock running low, customers who owe, fields with problems.
            </p>
            <ul className="mt-7 grid gap-3">
              {["Revenue, expenses and profit, always up to date", "Alerts before feed runs out, not after", "Every change has a name and a time on it"].map((t) => (
                <li key={t} className="flex items-start gap-3 text-[16px] text-ink">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-good-bg text-good">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- Staff */}
      <section id="staff" className="scroll-mt-4 bg-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
          <div>
            <Eyebrow>For farm staff</Eyebrow>
            <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">Five big buttons. Nothing to learn.</h2>
            <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-muted-foreground">
              Take feed out, bring stock in, record a sale or an expense, tick off a task. Staff pick from cards, type a number and tap Save. A big green tick shows it worked.
            </p>
            <div className="mt-8 grid max-w-[520px] gap-3 sm:grid-cols-2">
              {[
                { t: "Made for the phone", b: "Large buttons, plain words, works on any smartphone." },
                { t: "Never saves twice", b: "A shaky network or a double tap won't duplicate a record." },
                { t: "Staff see their own work", b: "Totals and money reports stay with owners and managers." },
                { t: "Invite by WhatsApp", b: "Send a link. They choose a password and they're in." },
              ].map((f) => (
                <div key={f.t} className="rounded-2xl border bg-canvas p-4">
                  <p className="font-semibold text-forest">{f.t}</p>
                  <p className="mt-1 text-[14.5px] text-muted-foreground">{f.b}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[520px]">
            <div className="relative aspect-[4/5] overflow-hidden rounded-[28px]">
              <Image src={eggs} alt="A hand picking a fresh egg from stacked egg trays" placeholder="blur" sizes="(min-width: 1024px) 520px, 100vw" className="object-cover" fill />
            </div>
            <PhoneMock className="absolute -bottom-8 left-1/2 -translate-x-1/2 sm:right-[-20px] sm:left-auto sm:translate-x-0" />
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- Features */}
      <section className="bg-canvas">
        <div className="mx-auto max-w-[1200px] px-4 pt-28 pb-20 sm:px-6 lg:pb-28">
          <div className="max-w-[640px]">
            <Eyebrow>Everything in one place</Eyebrow>
            <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">From the pen to the bank.</h2>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <article key={f.title} className="rounded-2xl border bg-white p-6 transition-shadow hover:shadow-[0_18px_40px_-24px_rgba(13,59,30,.45)]">
                <span className="font-heading text-[15px] text-leaf">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-[24px] leading-tight text-forest">{f.title}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-muted-foreground">{f.body}</p>
              </article>
            ))}
          </div>
          <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-dashed border-leaf/50 bg-white/60 p-5 sm:flex-row sm:items-center">
            <span className="shrink-0 rounded-full bg-warn-bg px-3 py-1 text-[13px] font-bold text-warn-ink">Coming soon</span>
            <p className="text-[15px] text-ink">{COMING.join(" · ")}</p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Image band */}
      <section className="relative isolate overflow-hidden">
        <Image src={riceField} alt="" placeholder="blur" sizes="100vw" className="-z-10 object-cover object-[50%_60%]" fill />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-forest via-forest/85 to-forest/20" />
        <div className="mx-auto max-w-[1200px] px-4 py-24 text-white sm:px-6 lg:py-32">
          <div className="max-w-[620px]">
            <ShieldCheck className="size-9 text-lime" />
            <h2 className="mt-5 text-[36px] leading-[1.1] sm:text-[46px]">Nothing on your farm gets secretly changed.</h2>
            <p className="mt-5 text-[17px] leading-relaxed text-[#dcebd8]">
              Records are never wiped. A mistake is undone in the open, with the name of the person who did it. Each farm&apos;s records are locked off from every other farm on the platform.
            </p>
            <ul className="mt-7 flex flex-wrap gap-2.5 text-[14.5px] font-semibold">
              {["Full history on every item", "Undo, never erase", "Private to your farm"].map((t) => (
                <li key={t} className="flex items-center gap-2 rounded-full bg-white/12 px-4 py-2 backdrop-blur-sm">
                  <Lock className="size-3.5 text-lime" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------------- Brand */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-[1200px] items-center gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:py-28">
          <div>
            <Eyebrow>Your brand</Eyebrow>
            <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">Your farm. Your name. Your colours.</h2>
            <p className="mt-5 max-w-[480px] text-[17px] leading-relaxed text-muted-foreground">
              Your staff open an app with your farm&apos;s name and colours on it, not ours. Tell us your colours when you book, and change them any time.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { ...COLOUR_PAIRS[2], name: "Riverside Poultry" },
              { ...COLOUR_PAIRS[0], name: "Green Acres" },
              { ...COLOUR_PAIRS[1], name: "Sunrise Fish Farm" },
              { ...COLOUR_PAIRS[3], name: "Palm Grove" },
              { ...COLOUR_PAIRS[4], name: "Mama Ngozi Farms" },
              { ...COLOUR_PAIRS[5], name: "Northfield Agro" },
            ].map((b, i) => (
              <div key={b.name} className={i % 2 ? "sm:translate-y-6" : ""}>
                <BrandedHeaderMock name={b.name} primary={b.primary} accent={b.accent} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- How it works */}
      <section id="how-it-works" className="scroll-mt-4 bg-canvas">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1fr] lg:py-28">
          <div>
            <Eyebrow>How it works</Eyebrow>
            <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">Up and running in days, not months.</h2>
            <ol className="mt-10 grid gap-7">
              {STEPS.map((s) => (
                <li key={s.n} className="flex gap-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-leaf/40 font-heading text-[18px] text-forest">{s.n}</span>
                  <div>
                    <h3 className="font-sans text-[19px] font-semibold text-forest">{s.title}</h3>
                    <p className="mt-1 text-[15.5px] leading-relaxed text-muted-foreground">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href="/demo" className="mt-10 inline-flex h-13 items-center gap-2 rounded-full bg-forest px-7 text-[16px] font-semibold text-white transition-transform hover:-translate-y-0.5">
              Book a demo <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 self-center">
            <div className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-[24px]">
              <Image src={tomatoHarvest} alt="Farmers smiling beside baskets of freshly harvested tomatoes" placeholder="blur" sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" fill />
            </div>
            <div className="relative aspect-square overflow-hidden rounded-[24px]">
              <Image src={okraMarket} alt="A trader arranging fresh okra at a local market" placeholder="blur" sizes="(min-width: 1024px) 280px, 50vw" className="object-cover" fill />
            </div>
            <div className="flex flex-col justify-end rounded-[24px] bg-forest p-5 text-white">
              <p className="font-heading text-[44px] leading-none text-sun">2 min</p>
              <p className="mt-2 text-[14.5px] text-[#dcebd8]">to tell us about your farm. We do the setup.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------ FAQ */}
      <section id="faq" className="scroll-mt-4 bg-white">
        <div className="mx-auto max-w-[860px] px-4 py-20 sm:px-6 lg:py-28">
          <Eyebrow>Questions</Eyebrow>
          <h2 className="mt-3 text-[38px] leading-[1.08] text-forest sm:text-[48px]">What farmers ask us.</h2>
          <div className="mt-10 divide-y rounded-2xl border">
            {FAQ.map((f) => (
              <details key={f.q} className="group px-5 py-1 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[17px] font-semibold text-forest [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <ChevronDown className="size-5 shrink-0 text-leaf transition-transform group-open:rotate-180" />
                </summary>
                <p className="pb-5 text-[15.5px] leading-relaxed text-muted-foreground">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Final CTA */}
      <section className="bg-white px-4 pb-20 sm:px-6">
        <div className="relative mx-auto max-w-[1200px] overflow-hidden rounded-[32px] bg-forest px-6 py-14 text-center text-white sm:px-12 sm:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(50% 80% at 50% 0%, rgba(176,203,56,.25), transparent 70%)" }} />
          <h2 className="relative mx-auto max-w-[720px] text-[36px] leading-[1.08] sm:text-[52px]">Ready to see your farm clearly?</h2>
          <p className="relative mx-auto mt-4 max-w-[520px] text-[17px] text-[#dcebd8]">Book a demo. We&apos;ll set up your farm with your name and colours and show you around.</p>
          <div className="relative mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/demo" className="inline-flex h-13 items-center gap-2 rounded-full bg-sun px-7 text-[16px] font-semibold text-forest transition-transform hover:-translate-y-0.5">
              Book a demo <ArrowRight className="size-4" />
            </Link>
            <Link href="/login" className="inline-flex h-13 items-center rounded-full border border-white/25 px-7 text-[16px] font-semibold transition-colors hover:bg-white/10">
              Partner login
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
