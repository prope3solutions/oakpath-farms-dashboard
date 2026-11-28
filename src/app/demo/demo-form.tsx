"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Check, Sprout } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, SelectField, TextAreaField } from "@/components/form-field";
import { LogoPicker } from "@/components/logo-picker";
import { COLOUR_PAIRS, CONTACT_VIA, FARM_TYPES, NG_STATES, TEAM_SIZES } from "@/lib/farm-request";
import { contrastWithWhite, farmRequestSchema } from "@/lib/validation";
import { requestFarmAction, uploadRequestLogoAction } from "./actions";

type Values = z.input<typeof farmRequestSchema>;

// One screen per step; "Next" checks only that step's fields.
const STEPS: { label: string; fields: (keyof Values)[] }[] = [
  { label: "About you", fields: ["fullName", "phone", "email"] },
  { label: "Your farm", fields: ["farmName", "state", "city", "farmTypes", "teamSize"] },
  { label: "Your brand", fields: ["colorPrimary", "colorAccent"] },
  { label: "Reach you", fields: ["contactVia", "bestTime", "message"] },
];

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4">
      <legend className="float-left mb-1 w-full">
        <span className="block font-heading text-[24px] leading-tight text-forest">{title}</span>
        {hint ? <span className="mt-0.5 block text-[14.5px] text-muted-foreground">{hint}</span> : null}
      </legend>
      {children}
    </fieldset>
  );
}

/** A small picture of the dashboard in the farm's own logo and colours. */
function DashboardPreview({ name, primary, accent, logo }: { name: string; primary: string; accent: string; logo?: string }) {
  const bars = [38, 55, 44, 70, 62, 85];
  return (
    <div className="overflow-hidden rounded-2xl border bg-[#F6F7F2] shadow-sm" aria-label="Preview of your dashboard">
      <div className="flex items-center gap-2.5 px-3.5 py-3 text-white" style={{ background: primary }}>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="size-8 shrink-0 rounded-full bg-white object-contain p-0.5" />
        ) : (
          <span className="grid size-8 shrink-0 place-items-center rounded-full" style={{ background: accent, color: primary }}>
            <Sprout className="size-4" />
          </span>
        )}
        <span className="truncate font-heading text-[17px]">{name || "Your farm"}</span>
        <span className="ml-auto hidden gap-1.5 sm:flex">
          {[0, 1, 2].map((i) => (
            <span key={i} className="h-1.5 w-8 rounded-full bg-white/40" />
          ))}
        </span>
      </div>
      <div className="grid gap-3 p-3.5">
        <div className="grid grid-cols-3 gap-2">
          {[
            ["Sales", "₦1.2M"],
            ["Spent", "₦480k"],
            ["Tasks", "6"],
          ].map(([l, v], i) => (
            <div key={l} className="rounded-xl bg-white p-2.5">
              <p className="text-[11px] text-muted-foreground">{l}</p>
              <p className="text-[17px] font-semibold" style={{ color: i === 0 ? primary : undefined }}>
                {v}
              </p>
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-white p-3">
          <div className="flex h-20 items-end gap-1.5">
            {bars.map((h, i) => (
              <span key={i} className="flex-1 rounded-t" style={{ height: `${h}%`, background: i === bars.length - 1 ? accent : primary }} />
            ))}
          </div>
        </div>
        <span className="inline-flex h-9 items-center justify-center rounded-full text-[13px] font-semibold" style={{ background: accent, color: primary }}>
          Add stock
        </span>
      </div>
    </div>
  );
}

export function DemoForm() {
  const [step, setStep] = useState(0);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<{ name: string; via: string }>();
  const [logo, setLogo] = useState<{ path: string; preview: string }>();
  const [fromLogo, setFromLogo] = useState<{ primary: string; accent: string } | null>(null);
  const form = useForm<Values>({
    resolver: zodResolver(farmRequestSchema),
    defaultValues: {
      fullName: "",
      farmName: "",
      email: "",
      phone: "",
      state: "" as Values["state"],
      city: "",
      farmTypes: [],
      teamSize: "",
      colorPrimary: COLOUR_PAIRS[0].primary,
      colorAccent: COLOUR_PAIRS[0].accent,
      contactVia: "whatsapp",
      bestTime: "",
      message: "",
    },
  });
  const [farmName, farmTypes, primary, accent, contactVia] = useWatch({ control: form.control, name: ["farmName", "farmTypes", "colorPrimary", "colorAccent", "contactVia"] });
  const e = form.formState.errors;
  const last = STEPS.length - 1;

  const toggleType = (t: (typeof FARM_TYPES)[number]) => {
    const now = farmTypes ?? [];
    form.setValue("farmTypes", now.includes(t) ? now.filter((x) => x !== t) : [...now, t], { shouldValidate: form.formState.isSubmitted });
  };
  const setColour = (k: "colorPrimary" | "colorAccent", v: string) => form.setValue(k, v.toUpperCase(), { shouldValidate: true });

  const goTo = (n: number) => {
    setStep(n);
    setError(undefined);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const next = async () => {
    if (await form.trigger(STEPS[step].fields)) goTo(step + 1);
  };

  const submitAll = form.handleSubmit((values) => {
    setError(undefined);
    startTransition(async () => {
      const result = await requestFarmAction(values, logo?.path);
      if (result.ok) {
        setSentTo({ name: values.fullName.split(" ")[0], via: CONTACT_VIA.find((c) => c.value === values.contactVia)?.label ?? "phone" });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setError(result.error);
    });
  });

  // Enter on an early step moves on; only the last step sends the request.
  const onSubmit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (step < last) void next();
    else void submitAll();
  };

  if (sentTo) {
    return (
      <div className="self-start rounded-[28px] bg-white p-7 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)] sm:p-10" role="status">
        <span className="grid size-14 place-items-center rounded-full bg-good-bg text-good">
          <Check className="size-7" strokeWidth={3} />
        </span>
        <h2 className="mt-5 text-[34px] leading-tight text-forest">Thank you, {sentTo.name}.</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
          We have your request. We will reach you by {sentTo.via.toLowerCase()} within one working day to arrange your demo.
        </p>
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
          When your farm is ready, we send you a link. Open it, choose a password, and you are in.
        </p>
        <Link href="/" className="mt-7 inline-flex h-12 items-center rounded-full bg-forest px-6 font-semibold text-white">
          Back to home
        </Link>
      </div>
    );
  }

  const primaryOk = !primary || contrastWithWhite(primary) >= 4.5;
  const showPrimary = primaryOk && primary ? primary : COLOUR_PAIRS[0].primary;
  const showAccent = accent || COLOUR_PAIRS[0].accent;

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-7 self-start rounded-[28px] bg-white p-5 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)] sm:p-9">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[30px] leading-tight text-forest sm:text-[36px]">Tell us about your farm</h2>
        <span className="mt-1 shrink-0 rounded-full bg-tint px-3 py-1 text-[13px] font-medium text-muted-foreground">About 2 min</span>
      </div>

      <div className="-mt-3 grid gap-2">
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s.label} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-forest" : "bg-tint"}`} />
          ))}
        </div>
        <p className="text-[14px] font-medium text-muted-foreground">
          Step {step + 1} of {STEPS.length} · {STEPS[step].label}
        </p>
      </div>

      {step === 0 && (
        <Section title="About you">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="d-name" label="Full name" autoComplete="name" placeholder="Your name" error={e.fullName?.message} {...form.register("fullName")} />
            <FormField id="d-phone" label="Phone / WhatsApp" type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 000 0000" error={e.phone?.message} {...form.register("phone")} />
          </div>
          <FormField
            id="d-email"
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@yourfarm.com"
            hint="Your login link goes to this address."
            error={e.email?.message}
            {...form.register("email")}
          />
        </Section>
      )}

      {step === 1 && (
        <Section title="Your farm">
          <FormField id="d-farm" label="Farm name" autoComplete="organization" placeholder="e.g. Green Acres Farm" error={e.farmName?.message} {...form.register("farmName")} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField id="d-state" label="State" placeholder="Choose…" options={NG_STATES.map((s) => ({ value: s, label: s }))} error={e.state?.message} {...form.register("state")} />
            <FormField id="d-city" label="Town or city" placeholder="e.g. Port Harcourt" error={e.city?.message} {...form.register("city")} />
          </div>
          <div className="grid gap-2">
            <p id="d-types-label" className="text-[15px] font-semibold">
              What do you run? <span className="font-normal text-muted-foreground">Pick all that apply.</span>
            </p>
            <div role="group" aria-labelledby="d-types-label" className="flex flex-wrap gap-2">
              {FARM_TYPES.map((t) => {
                const on = farmTypes?.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleType(t)}
                    className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium transition-colors ${on ? "border-forest bg-forest text-white" : "border-input bg-white text-ink hover:border-forest/50"}`}
                  >
                    {on ? <Check className="size-4" strokeWidth={3} /> : null}
                    {t}
                  </button>
                );
              })}
            </div>
            {e.farmTypes ? <p className="text-sm font-medium text-bad">{e.farmTypes.message}</p> : null}
          </div>
          <SelectField id="d-team" label="How many staff?" placeholder="Choose…" options={TEAM_SIZES.map((s) => ({ value: s, label: s }))} error={e.teamSize?.message} {...form.register("teamSize")} />
        </Section>
      )}

      {step === 2 && (
        <Section title="Your brand" hint="Your staff will see the app in these colours. You can change them later.">
          <LogoPicker
            label="Your logo (optional)"
            hint="PNG or JPG. We will suggest colours from it. You can also send it later."
            previewUrl={logo?.preview}
            onRemove={() => {
              setLogo(undefined);
              setFromLogo(null);
            }}
            onPicked={async (picked) => {
              const fd = new FormData();
              fd.append("logo", picked.file);
              const r = await uploadRequestLogoAction(fd);
              if (!r.ok) return r.error;
              setLogo({ path: r.path, preview: picked.previewUrl });
              if (picked.colours) {
                setFromLogo(picked.colours);
                setColour("colorPrimary", picked.colours.primary);
                setColour("colorAccent", picked.colours.accent);
              }
            }}
          />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {[...(fromLogo ? [{ name: "From your logo", ...fromLogo }] : []), ...COLOUR_PAIRS].map((c) => {
              const on = primary === c.primary && accent === c.accent;
              return (
                <button
                  key={c.name}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${c.name} colours`}
                  onClick={() => {
                    setColour("colorPrimary", c.primary);
                    setColour("colorAccent", c.accent);
                  }}
                  className={`grid gap-1.5 rounded-xl border p-2 text-[12.5px] font-medium transition-colors ${on ? "border-forest ring-2 ring-forest/25" : "border-input hover:border-forest/50"}`}
                >
                  <span className="flex h-8 overflow-hidden rounded-md">
                    <span className="flex-[2]" style={{ background: c.primary }} />
                    <span className="flex-1" style={{ background: c.accent }} />
                  </span>
                  {c.name}
                </button>
              );
            })}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["colorPrimary", "Main colour", primary],
                ["colorAccent", "Accent colour", accent],
              ] as const
            ).map(([k, label, v]) => (
              <div key={k} className="grid gap-1.5">
                <label htmlFor={`d-${k}`} className="text-[15px] font-semibold">
                  {label}
                </label>
                <div className="flex items-center gap-2">
                  <input id={`d-${k}`} type="color" value={v || "#000000"} onChange={(ev) => setColour(k, ev.target.value)} className="h-11 w-14 cursor-pointer rounded-lg border border-input bg-white p-1" />
                  <span className="font-mono text-sm">{v}</span>
                </div>
              </div>
            ))}
          </div>
          {e.colorPrimary ? <p className="text-sm font-medium text-bad">{e.colorPrimary.message}</p> : null}
          <div className="grid gap-2">
            <p className="text-[15px] font-semibold">How your dashboard will look</p>
            <DashboardPreview name={farmName?.trim() ?? ""} primary={showPrimary} accent={showAccent} logo={logo?.preview} />
          </div>
        </Section>
      )}

      {step === 3 && (
        <Section title="How should we reach you?">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <p className="text-[15px] font-semibold">Contact me by</p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-tint p-1">
                {CONTACT_VIA.map((c) => (
                  <label key={c.value} className={`grid min-h-10 cursor-pointer place-items-center rounded-lg text-[14.5px] font-semibold transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${contactVia === c.value ? "bg-white text-forest shadow-sm" : "text-muted-foreground"}`}>
                    <input type="radio" value={c.value} className="sr-only" {...form.register("contactVia")} />
                    {c.label}
                  </label>
                ))}
              </div>
            </div>
            <FormField id="d-time" label="Best time to reach you" placeholder="e.g. Weekdays after 4pm" error={e.bestTime?.message} {...form.register("bestTime")} />
          </div>
          <TextAreaField id="d-msg" label="What should the app help you with most?" rows={3} placeholder="e.g. I can't tell where the feed goes. Some customers owe and I lose track." error={e.message?.message} {...form.register("message")} />
        </Section>
      )}

      <FormError>{error}</FormError>
      <div className="flex gap-3">
        {step > 0 ? (
          <button type="button" onClick={() => goTo(step - 1)} className="inline-flex h-14 items-center justify-center gap-2 rounded-2xl border border-input px-5 text-[17px] font-semibold text-forest">
            <ArrowLeft className="size-5" /> Back
          </button>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-forest text-[17px] font-semibold text-sun transition-opacity disabled:opacity-60"
        >
          {pending ? (
            "Sending…"
          ) : step < last ? (
            <>
              Next <ArrowRight className="size-5" />
            </>
          ) : (
            <>
              Request my demo <ArrowRight className="size-5" />
            </>
          )}
        </button>
      </div>
      <p className="-mt-3 text-center text-[14px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-forest underline underline-offset-4">
          Partner login
        </Link>
      </p>
    </form>
  );
}
