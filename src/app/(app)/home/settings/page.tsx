import { ArrowLeft, Check, Languages } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { LANGS, getLang, getT } from "@/lib/i18n";
import { setLanguageAction } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default async function WorkerSettings() {
  const [t, lang] = await Promise.all([getT(), getLang()]);
  return (
    <>
      <Link href="/home" className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-forest hover:bg-tint">
        <ArrowLeft className="size-5" /> {t.back}
      </Link>
      <h1 className="mt-1 text-[32px] leading-tight text-forest">{t.settingsTitle}</h1>
      <p className="mt-1 text-muted-foreground">{t.settingsIntro}</p>

      <section className="mt-6 rounded-3xl bg-white p-4 shadow-[0_1px_2px_rgba(16,40,24,.05),0_10px_28px_-14px_rgba(16,40,24,.18)] ring-1 ring-black/[.04]">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-tint text-forest">
            <Languages className="size-5" />
          </span>
          <div>
            <h2 className="text-[22px] leading-tight text-forest">{t.languageTitle}</h2>
            <p className="text-[14.5px] text-muted-foreground">{t.languageHint}</p>
          </div>
        </div>

        {/* Each choice is a button that saves straight away. */}
        <form action={setLanguageAction} className="mt-4 grid gap-2.5">
          {LANGS.map((l) => {
            const on = l.value === lang;
            return (
              <button
                key={l.value}
                type="submit"
                name="lang"
                value={l.value}
                aria-pressed={on}
                className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 px-4 text-left transition-colors active:scale-[.99] ${on ? "border-forest bg-tint" : "border-line bg-white hover:border-forest/40"}`}
              >
                <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 ${on ? "border-forest bg-forest text-white" : "border-input text-transparent"}`}>
                  <Check className="size-4" strokeWidth={3} />
                </span>
                <span>
                  <span className="block text-[19px] leading-tight font-semibold">{l.label}</span>
                  <span className="block text-[14.5px] text-muted-foreground">{l.sub}</span>
                </span>
              </button>
            );
          })}
        </form>
      </section>
    </>
  );
}
