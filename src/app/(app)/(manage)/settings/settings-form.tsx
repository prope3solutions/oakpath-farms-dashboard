"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Sprout } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, FormOk, SelectField } from "@/components/form-field";
import { LogoPicker } from "@/components/logo-picker";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { farmSettingsSchema, TIMEZONES } from "@/lib/validation";
import { saveFarmSettingsAction, uploadFarmLogoAction } from "./actions";

type Values = z.input<typeof farmSettingsSchema>;

// The app's built-in look (from the mockup), used when a farm sets none.
const DEFAULT_PRIMARY = "#0D3B1E";
const DEFAULT_ACCENT = "#FFC954";

function ColourField({ id, label, value, fallback, onChange, error, hint }: { id: string; label: string; value: string; fallback: string; onChange: (v: string) => void; error?: string; hint: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input id={id} type="color" value={value || fallback} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-11 w-16 cursor-pointer rounded-lg border border-input bg-white p-1" />
        <span className="font-mono text-sm">{value || `${fallback} (default)`}</span>
        {value ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            Use default
          </Button>
        ) : null}
      </div>
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function SettingsForm({ initial }: { initial: Values }) {
  const form = useForm<Values>({ resolver: zodResolver(farmSettingsSchema), defaultValues: initial });
  const [name, logoUrl, primary, accent] = useWatch({ control: form.control, name: ["name", "logoUrl", "colorPrimary", "colorAccent"] });
  const { pending, error, message, submit } = useSubmit(saveFarmSettingsAction);
  const e = form.formState.errors;
  const set = (k: "colorPrimary" | "colorAccent") => (v: string) => form.setValue(k, v, { shouldValidate: true, shouldDirty: true });

  return (
    <div className="grid items-start gap-[18px] lg:grid-cols-[minmax(0,1fr)_340px]">
      <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-5">
        <FormField id="s-name" label="Farm name" error={e.name?.message} {...form.register("name")} />
        <LogoPicker
          label="Logo"
          hint="A square PNG with a clear background works best. Tap Save to use it."
          previewUrl={logoUrl || null}
          onRemove={() => form.setValue("logoUrl", "", { shouldDirty: true })}
          onPicked={async (picked) => {
            const fd = new FormData();
            fd.append("logo", picked.file);
            const r = await uploadFarmLogoAction(fd);
            if (!r.ok) return r.error;
            form.setValue("logoUrl", r.url, { shouldDirty: true, shouldValidate: true });
          }}
        />
        {e.logoUrl ? <p className="-mt-3 text-sm font-medium text-bad">{e.logoUrl.message}</p> : null}
        <div className="grid gap-5 sm:grid-cols-2">
          <ColourField id="s-primary" label="Main colour" value={primary ?? ""} fallback={DEFAULT_PRIMARY} onChange={set("colorPrimary")} error={e.colorPrimary?.message} hint="Sidebar, headings and buttons. Must be dark." />
          <ColourField id="s-accent" label="Accent colour" value={accent ?? ""} fallback={DEFAULT_ACCENT} onChange={set("colorAccent")} error={e.colorAccent?.message} hint="Highlights and badges." />
        </div>
        <SelectField id="s-tz" label="Timezone" options={TIMEZONES.map((t) => ({ value: t, label: t.replace("_", " ") }))} {...form.register("timezone")} />
        <FormError>{error}</FormError>
        <FormOk>{message}</FormOk>
        <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
          {pending ? "Saving…" : "Save settings"}
        </Button>
      </form>

      {/* Live preview of the sidebar with the chosen look. */}
      <aside aria-label="Preview" className="overflow-hidden rounded-2xl border">
        <div className="p-5" style={{ background: primary || DEFAULT_PRIMARY }}>
          <div className="flex items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logoUrl} alt="" width={44} height={44} className="size-11 object-contain" />
            ) : (
              <span className="grid size-11 place-items-center rounded-full" style={{ background: accent || DEFAULT_ACCENT, color: primary || DEFAULT_PRIMARY }}>
                <Sprout className="size-6" />
              </span>
            )}
            <span className="font-heading text-[22px] text-white">{name || "Farm name"}</span>
          </div>
          <div className="mt-5 grid gap-1 text-[#dcebd8]">
            <span className="rounded-xl bg-white/10 px-3 py-2 text-white" style={{ boxShadow: `inset 3px 0 0 ${accent || DEFAULT_ACCENT}` }}>
              Overview
            </span>
            <span className="flex items-center justify-between px-3 py-2">
              Inventory
              <span className="rounded-full px-2 text-xs font-bold text-[#3a2900]" style={{ background: accent || DEFAULT_ACCENT }}>
                3
              </span>
            </span>
          </div>
        </div>
        <div className="bg-canvas p-5">
          <p className="font-heading text-2xl" style={{ color: primary || DEFAULT_PRIMARY }}>
            Farm overview
          </p>
          <span className="mt-3 inline-block rounded-lg px-4 py-2 font-semibold text-white" style={{ background: primary || DEFAULT_PRIMARY }}>
            Button
          </span>
        </div>
      </aside>
    </div>
  );
}
