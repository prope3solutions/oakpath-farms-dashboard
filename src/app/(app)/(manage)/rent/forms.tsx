"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { FormError, FormField, FormOk, SelectField } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { newEntryId } from "@/components/worker/entry-ui";
import { leaseSchema } from "@/lib/validation";
import { addLeaseAction, payLeaseAction, updateLeaseAction } from "./actions";

export type LeaseValues = { name: string; landlord: string; landlordPhone: string; amount: string; frequency: "monthly" | "quarterly" | "yearly"; startsOn: string; endsOn: string; note: string };

const FREQ = [
  { value: "yearly", label: "Once a year" },
  { value: "quarterly", label: "Every 3 months" },
  { value: "monthly", label: "Every month" },
];

/** Add or edit a lease. */
export function LeaseForm({ lease, today }: { lease?: { id: string } & LeaseValues; today: string }) {
  const empty: LeaseValues = { name: "", landlord: "", landlordPhone: "", amount: "", frequency: "yearly", startsOn: today, endsOn: "", note: "" };
  const [v, setV] = useState<LeaseValues>(lease ?? empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, error, message, submit } = useSubmit(lease ? updateLeaseAction.bind(null, lease.id) : addLeaseAction, () => {
    if (!lease) setV(empty);
  });
  const set = (k: keyof LeaseValues) => (e: { target: { value: string } }) => setV((now) => ({ ...now, [k]: e.target.value }));
  const p = lease?.id ?? "new";
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const check = leaseSchema.safeParse(v);
        if (!check.success) return setErrors(Object.fromEntries(check.error.issues.map((i) => [String(i.path[0]), i.message])));
        setErrors({});
        submit(v);
      }}
      className="grid gap-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id={`ls-name-${p}`} label="What are you renting?" placeholder="e.g. Farm land, Ikorodu" value={v.name} onChange={set("name")} error={errors.name} />
        <FormField id={`ls-landlord-${p}`} label="Who do you pay? (optional)" placeholder="e.g. Chief Okoro" value={v.landlord} onChange={set("landlord")} />
        <FormField id={`ls-phone-${p}`} label="Their phone (optional)" type="tel" inputMode="tel" maxLength={20} placeholder="0803 000 0000" value={v.landlordPhone} onChange={set("landlordPhone")} error={errors.landlordPhone} />
        <FormField id={`ls-amount-${p}`} label="Rent each time (₦)" inputMode="decimal" placeholder="e.g. 1,200,000" value={v.amount} onChange={set("amount")} error={errors.amount} />
        <SelectField id={`ls-freq-${p}`} label="How often?" options={FREQ} value={v.frequency} onChange={set("frequency")} />
        <FormField id={`ls-start-${p}`} label="Rent started on" type="date" value={v.startsOn} onChange={set("startsOn")} error={errors.startsOn} hint="The first rent date. Later dates follow from it." />
        <FormField id={`ls-end-${p}`} label="Lease ends on (optional)" type="date" value={v.endsOn} onChange={set("endsOn")} error={errors.endsOn} hint="We remind you before it ends." />
        <FormField id={`ls-note-${p}`} label="Note (optional)" placeholder="e.g. 5 hectares, near the river" value={v.note} onChange={set("note")} />
      </div>
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : lease ? "Save changes" : "Add"}
      </Button>
    </form>
  );
}

/** "Pay rent" for the period that is due: amount (filled in), date (any past day), how. */
export function PayRentButton({ leaseId, period, periodLabel, amount, today }: { leaseId: string; period: string; periodLabel: string; amount: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [id] = useState(newEntryId);
  const [v, setV] = useState({ amount, paidOn: today, method: "transfer" as "transfer" | "cash" | "other", note: "" });
  const { pending, error, submit } = useSubmit(payLeaseAction, () => setOpen(false));
  if (!open) {
    return (
      <Button type="button" size="lg" onClick={() => setOpen(true)}>
        <Check /> Paid rent
      </Button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({ id, leaseId, period, ...v });
      }}
      className="col-span-full grid gap-3 rounded-xl border bg-canvas p-3 animate-in fade-in slide-in-from-top-2 duration-300 sm:grid-cols-[1fr_1fr_auto]"
    >
      <p className="font-semibold sm:col-span-3">Rent from {periodLabel}</p>
      <FormField id={`rent-amt-${leaseId}`} label="Amount paid (₦)" inputMode="decimal" value={v.amount} onChange={(e) => setV((n) => ({ ...n, amount: e.target.value }))} />
      <FormField id={`rent-date-${leaseId}`} label="Paid on" type="date" max={today} value={v.paidOn} onChange={(e) => setV((n) => ({ ...n, paidOn: e.target.value }))} />
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-[15px] font-semibold">How</legend>
        <div className="flex gap-1.5">
          {(["transfer", "cash"] as const).map((m) => (
            <label key={m} className={`flex h-11 cursor-pointer items-center rounded-lg border px-3 font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${v.method === m ? "border-forest bg-white text-forest" : "border-input bg-white/60 text-muted-foreground"}`}>
              <input type="radio" name={`rent-m-${leaseId}`} value={m} checked={v.method === m} onChange={() => setV((n) => ({ ...n, method: m }))} className="sr-only" />
              {m === "transfer" ? "Transfer" : "Cash"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-3">
        <FormField id={`rent-note-${leaseId}`} label="Note (optional)" placeholder="e.g. Receipt number 0042" value={v.note} onChange={(e) => setV((n) => ({ ...n, note: e.target.value }))} />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : "Save: rent paid"}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <FormError>{error}</FormError>
      </div>
    </form>
  );
}
