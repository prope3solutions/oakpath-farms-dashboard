"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, SelectField, TextAreaField } from "@/components/form-field";
import { LogoMark } from "@/components/logo-mark";
import { LogoPicker } from "@/components/logo-picker";
import { PILL_PRIMARY } from "@/components/pill-button";
import { COLOUR_PAIRS, CONTACT_VIA, FARM_TYPES, NG_STATES, TEAM_SIZES } from "@/lib/farm-request";
import { contrastWithWhite, farmRequestSchema } from "@/lib/validation";
import { requestFarmAction, uploadRequestLogoAction } from "./actions";

type Values = z.input<typeof farmRequestSchema>;

// One screen per step; "Next" checks only that step's fields.
const STEPS: { label: string; fields: (keyof Values)[] }[] = [
  { label: "About you", fields: ["fullName", "phone", "email"] },
  { label: "Your farm", fields: ["farmName", "state", "city", "farmTypes", "teamSize"] },
  { label: "Your brand", fields: ["colorPrimary", "colorAccent"] },
  { label: "Contact", fields: ["contactVia", "bestTime", "message"] },
];

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <fieldset className="grid gap-4">
      <legend className="float-left w-full">
        <span className="sr-only">{title}</span>
        {hint ? <span className="block text-[14.5px] text-muted-foreground">{hint}</span> : null}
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
          <LogoMark size={32} />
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

/** "What do you run?": a drop-down you can tick several things in. Closes when you click elsewhere. */
function TypesDropdown({ selected, onToggle, error }: { selected: string[]; onToggle: (t: (typeof FARM_TYPES)[number]) => void; error?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (ev: PointerEvent) => {
      if (!box.current?.contains(ev.target as Node)) setOpen(false);
    };
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const summary = selected.length === 0 ? "Choose…" : selected.length <= 2 ? selected.join(", ") : `${selected.slice(0, 2).join(", ")} +${selected.length - 2}`;
  return (
    <div ref={box} className="grid gap-1.5">
      <span id="d-types-label" className="text-[15px] font-semibold">
        What do you run? <span className="font-normal text-muted-foreground">Pick any.</span>
      </span>
      <button
        type="button"
        id="d-types"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="d-types-label d-types"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-12 w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 text-left text-[16px] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 ${open ? "border-forest" : "border-input"} ${error ? "border-destructive" : ""}`}
      >
        <span className={`truncate ${selected.length ? "text-ink" : "text-muted-foreground"}`}>{summary}</span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div className="drop-rows" data-open={open}>
        <div>
          <ul role="listbox" aria-multiselectable="true" aria-labelledby="d-types-label" className="drop-inner mt-1 grid gap-1 rounded-2xl border bg-white p-2 shadow-[0_18px_36px_-22px_rgba(13,59,30,.45)] sm:grid-cols-2">
            {FARM_TYPES.map((t) => {
              const on = selected.includes(t);
              return (
                <li key={t} role="option" aria-selected={on}>
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    onClick={() => onToggle(t)}
                    className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[15.5px] transition-colors ${on ? "bg-tint font-semibold text-forest" : "text-ink hover:bg-canvas"}`}
                  >
                    <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-md border-2 ${on ? "border-forest bg-forest text-white" : "border-input bg-white text-transparent"}`}>
                      <Check className="size-3.5" strokeWidth={3} />
                    </span>
                    {t}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}

/** Pick one: same look as the farm-types drop-down, opens inside the form and closes on a pick. */
function ChoiceDropdown({ id, label, options, value, onPick, error }: { id: string; label: string; options: readonly string[]; value: string; onPick: (v: string) => void; error?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (ev: PointerEvent) => {
      if (!box.current?.contains(ev.target as Node)) setOpen(false);
    };
    const esc = (ev: KeyboardEvent) => ev.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={box} className="grid gap-1.5">
      <span id={`${id}-label`} className="text-[15px] font-semibold">
        {label}
      </span>
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={`${id}-label ${id}`}
        onClick={() => setOpen((o) => !o)}
        className={`flex h-12 w-full items-center justify-between gap-3 rounded-xl border bg-white px-4 text-left text-[16px] outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 ${open ? "border-forest" : "border-input"} ${error ? "border-destructive" : ""}`}
      >
        <span className={`truncate ${value ? "text-ink" : "text-muted-foreground"}`}>{value || "Choose…"}</span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>
      <div className="drop-rows" data-open={open}>
        <div>
          <ul role="listbox" aria-labelledby={`${id}-label`} className="drop-inner mt-1 grid gap-1 rounded-2xl border bg-white p-2 shadow-[0_18px_36px_-22px_rgba(13,59,30,.45)]">
            {options.map((o) => {
              const on = o === value;
              return (
                <li key={o} role="option" aria-selected={on}>
                  <button
                    type="button"
                    tabIndex={open ? 0 : -1}
                    onClick={() => {
                      onPick(o);
                      setOpen(false);
                    }}
                    className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-[15.5px] transition-colors ${on ? "bg-tint font-semibold text-forest" : "text-ink hover:bg-canvas"}`}
                  >
                    {o}
                    {on ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}

export function DemoForm() {
  const [step, setStep] = useState(0);
  // Which way we are moving, so the next step slides in from the right (forward) or the left (back).
  const [dir, setDir] = useState<1 | -1>(1);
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
  const [farmName, farmTypes, primary, accent, contactVia, teamSize] = useWatch({ control: form.control, name: ["farmName", "farmTypes", "colorPrimary", "colorAccent", "contactVia", "teamSize"] });
  const e = form.formState.errors;
  const last = STEPS.length - 1;

  const toggleType = (t: (typeof FARM_TYPES)[number]) => {
    const now = farmTypes ?? [];
    form.setValue("farmTypes", now.includes(t) ? now.filter((x) => x !== t) : [...now, t], { shouldValidate: form.formState.isSubmitted });
  };
  const setColour = (k: "colorPrimary" | "colorAccent", v: string) => form.setValue(k, v.toUpperCase(), { shouldValidate: true });

  const goTo = (n: number) => {
    setDir(n >= step ? 1 : -1);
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
      <div className="rounded-[28px] bg-white p-7 text-center text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)] sm:p-10" role="status">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-good-bg text-good">
          <Check className="size-7" strokeWidth={3} />
        </span>
        <h2 className="mt-5 text-[34px] leading-tight text-forest">Thank you, {sentTo.name}.</h2>
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
          We got your request. We will reach you by {sentTo.via.toLowerCase()} within one working day.
        </p>
        <p className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
          When your farm is ready, we email you a link. Open it, set your password, and you are in your own farm.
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
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5 rounded-[28px] bg-white p-5 text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)] sm:p-7">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[26px] leading-tight text-forest sm:text-[30px]">Set up your farm</h2>
        <span className="mt-1 shrink-0 rounded-full bg-tint px-3 py-1 text-[13px] font-medium text-muted-foreground">Under a minute</span>
      </div>

      <div className="-mt-2 grid gap-2">
        <div className="flex gap-1.5" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s.label} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-forest" : "bg-tint"}`} />
          ))}
        </div>
        <p className="text-[14px] font-medium text-muted-foreground">
          Step {step + 1} of {STEPS.length} · {STEPS[step].label}
        </p>
      </div>

      <div key={step} className={`animate-in fade-in duration-300 ease-out motion-reduce:animate-none ${dir > 0 ? "slide-in-from-right-8" : "slide-in-from-left-8"}`}>
      {step === 0 && (
        <Section title="About you">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="d-name" label="Full name" autoComplete="name" placeholder="Your name" error={e.fullName?.message} {...form.register("fullName")} />
            <FormField id="d-phone" label="Phone / WhatsApp" type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0803 000 0000" error={e.phone?.message} {...form.register("phone")} />
          </div>
          <FormField
            id="d-email"
            label="Email address"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@yourfarm.com"
            hint="We send your login link here."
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
          <TypesDropdown selected={farmTypes ?? []} onToggle={toggleType} error={e.farmTypes?.message} />
          <ChoiceDropdown id="d-team" label="Staff" options={TEAM_SIZES} value={teamSize ?? ""} onPick={(v) => form.setValue("teamSize", v as Values["teamSize"], { shouldValidate: true })} error={e.teamSize?.message} />
        </Section>
      )}

      {step === 2 && (
        <Section title="Your look" hint="Your staff see the app in these colours.">
          <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid content-start gap-4">
          <LogoPicker
            label="Logo (optional)"
            hint="PNG or JPG. We pick colours from it."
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
          {/* The logo's own colours get their own full-width row, so the six ready-made pairs keep their neat 3 x 2 grid. */}
          <div className="grid grid-cols-3 gap-2">
            {[...(fromLogo ? [{ name: "From your logo", ...fromLogo, wide: true }] : []), ...COLOUR_PAIRS.map((c) => ({ ...c, wide: false }))].map((c) => {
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
                  className={`rounded-xl border p-1.5 text-[12px] font-medium transition-colors ${c.wide ? "col-span-3 flex items-center gap-3 px-2.5 text-[13px]" : "grid content-start gap-1 text-center"} ${on ? "border-forest ring-2 ring-forest/25" : "border-input hover:border-forest/50"}`}
                >
                  <span className={`flex h-5 overflow-hidden rounded-md ${c.wide ? "w-16 shrink-0" : ""}`}>
                    <span className="flex-[2]" style={{ background: c.primary }} />
                    <span className="flex-1" style={{ background: c.accent }} />
                  </span>
                  <span className="truncate">{c.name}</span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(
              [
                ["colorPrimary", "Main", primary],
                ["colorAccent", "Accent", accent],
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
          </div>
          <div className="grid content-start gap-2">
            <p className="text-[15px] font-semibold">Your dashboard</p>
            <DashboardPreview name={farmName?.trim() ?? ""} primary={showPrimary} accent={showAccent} logo={logo?.preview} />
          </div>
          </div>
        </Section>
      )}

      {step === 3 && (
        <Section title="How can we reach you?">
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
            <FormField id="d-time" label="Best time" placeholder="e.g. After 4pm" error={e.bestTime?.message} {...form.register("bestTime")} />
          </div>
          <TextAreaField id="d-msg" label="What do you need most help with?" rows={3} placeholder="e.g. Track feed and who owes me" error={e.message?.message} {...form.register("message")} />
        </Section>
      )}

      </div>

      <FormError>{error}</FormError>
      <div className="flex gap-3">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            className="inline-flex h-12 items-center justify-center rounded-full border border-forest/25 bg-white px-7 text-[16px] font-semibold text-forest transition-[transform,background-color] duration-200 ease-out hover:bg-tint active:scale-[0.97]"
          >
            Back
          </button>
        ) : null}
        <button
          type="submit"
          disabled={pending}
          className={`${PILL_PRIMARY} flex-1`}
        >
          {pending ? "Sending…" : step < last ? "Next" : "Send"}
        </button>
      </div>
      <p className="-mt-2 text-center text-[14px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-forest underline underline-offset-4">
          Farm login
        </Link>
      </p>
    </form>
  );
}
