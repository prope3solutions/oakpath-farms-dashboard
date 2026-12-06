"use client";

import { Check } from "lucide-react";
import { useState } from "react";
import { FormError, FormField, FormOk, SelectField } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { newEntryId } from "@/components/worker/entry-ui";
import { payrollPersonSchema } from "@/lib/validation";
import { addPersonAction, payLabourAction, paySalaryAction, updatePersonAction } from "./actions";

type Option = { value: string; label: string };
export type PersonValues = { name: string; jobTitle: string; payType: "monthly" | "as_you_go"; monthly: string; usual: string; payDay: string; startedOn: string; userId: string };

const DAYS = Array.from({ length: 31 }, (_, i) => ({ value: String(i + 1), label: i === 30 ? "31 (last day of the month)" : String(i + 1) }));

/** Add or edit a person on the payroll. */
export function PersonForm({ person, members, today }: { person?: { id: string } & PersonValues; members: Option[]; today: string }) {
  const empty: PersonValues = { name: "", jobTitle: "", payType: "monthly", monthly: "", usual: "", payDay: "28", startedOn: today, userId: "" };
  const [v, setV] = useState<PersonValues>(person ?? empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, error, message, submit } = useSubmit(person ? updatePersonAction.bind(null, person.id) : addPersonAction, () => {
    if (!person) setV(empty);
  });
  const set = (k: keyof PersonValues) => (e: { target: { value: string } }) => setV((now) => ({ ...now, [k]: e.target.value }));
  const p = person?.id ?? "new";

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const check = payrollPersonSchema.safeParse(v);
        if (!check.success) return setErrors(Object.fromEntries(check.error.issues.map((i) => [String(i.path[0]), i.message])));
        setErrors({});
        submit(v);
      }}
      className="grid gap-4"
    >
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-[15px] font-semibold">How are they paid?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(
            [
              ["monthly", "Monthly salary", "Same amount every month"],
              ["as_you_go", "Pay as you go", "Paid each time they work, by the day or the job"],
            ] as const
          ).map(([k, title, hint]) => (
            <label key={k} className={`grid cursor-pointer gap-0.5 rounded-xl border px-4 py-3 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${v.payType === k ? "border-forest bg-tint" : "border-input bg-white"}`}>
              <input type="radio" name={`pp-type-${p}`} value={k} checked={v.payType === k} onChange={() => setV((now) => ({ ...now, payType: k }))} className="sr-only" />
              <b className={v.payType === k ? "text-forest" : ""}>{title}</b>
              <small className="text-muted-foreground">{hint}</small>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id={`pp-name-${p}`} label="Name" placeholder="e.g. Musa Bello" value={v.name} onChange={set("name")} error={errors.name} />
        <FormField id={`pp-job-${p}`} label="Job (optional)" placeholder="e.g. Poultry attendant" value={v.jobTitle} onChange={set("jobTitle")} />
        {v.payType === "monthly" ? (
          <>
            <FormField id={`pp-amount-${p}`} label="Monthly salary (₦)" inputMode="decimal" placeholder="e.g. 60,000" value={v.monthly} onChange={set("monthly")} error={errors.monthly} />
            <SelectField id={`pp-day-${p}`} label="Paid on day" options={DAYS} value={v.payDay} onChange={set("payDay")} error={errors.payDay} />
          </>
        ) : (
          <FormField id={`pp-usual-${p}`} label="Usual pay each time (₦, optional)" inputMode="decimal" placeholder="e.g. 5,000 a day" hint="Fills in the amount for you. You can change it each time." value={v.usual} onChange={set("usual")} error={errors.usual} />
        )}
        <FormField id={`pp-start-${p}`} label="Started on" type="date" max={today} value={v.startedOn} onChange={set("startedOn")} error={errors.startedOn} />
        {members.length ? (
          <SelectField id={`pp-user-${p}`} label="Their login (optional)" placeholder="Not linked" options={members} value={v.userId} onChange={set("userId")} />
        ) : null}
      </div>
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : person ? "Save changes" : "Add person"}
      </Button>
    </form>
  );
}

/**
 * "Pay" on a person's row. Pay all of what is owed, or just a part (an advance):
 * the amount starts as the balance and can be changed. Anything paid above the
 * salary counts toward next month.
 */
export function PayButton({ personId, name, month, balance, label, today }: { personId: string; name: string; month: string; balance: string; label: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(newEntryId);
  const [v, setV] = useState({ amount: balance, paidOn: today, method: "transfer" as "transfer" | "cash" | "other", note: "" });
  const { pending, error, submit } = useSubmit(paySalaryAction, () => {
    setOpen(false);
    setId(newEntryId());
    setV({ amount: balance, paidOn: today, method: "transfer", note: "" });
  });

  if (!open) {
    return (
      <Button type="button" size="lg" variant={label === "Pay more" ? "outline" : "default"} onClick={() => setOpen(true)} aria-label={`${label}: ${name}`}>
        <Check /> {label}
      </Button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({ id, personId, month, ...v });
      }}
      className="col-span-full grid gap-3 rounded-xl border bg-canvas p-3 sm:grid-cols-[1fr_1fr_auto]"
    >
      <p className="font-semibold sm:col-span-3">
        Pay {name}: all or part of the salary
        <small className="block font-normal text-muted-foreground">Type the amount you are paying now. Paying part leaves the rest still owing. Paying more than is owed comes off next month.</small>
      </p>
      <FormField id={`pay-amt-${personId}`} label="Amount paid now (₦)" inputMode="decimal" value={v.amount} onChange={(e) => setV((n) => ({ ...n, amount: e.target.value }))} />
      <FormField id={`pay-date-${personId}`} label="Paid on" type="date" max={today} value={v.paidOn} onChange={(e) => setV((n) => ({ ...n, paidOn: e.target.value }))} />
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-[15px] font-semibold">How</legend>
        <div className="flex gap-1.5">
          {(["transfer", "cash"] as const).map((m) => (
            <label key={m} className={`flex h-11 cursor-pointer items-center rounded-lg border px-3 font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${v.method === m ? "border-forest bg-white text-forest" : "border-input bg-white/60 text-muted-foreground"}`}>
              <input type="radio" name={`pay-m-${personId}`} value={m} checked={v.method === m} onChange={() => setV((n) => ({ ...n, method: m }))} className="sr-only" />
              {m === "transfer" ? "Transfer" : "Cash"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-3">
        <FormField id={`pay-note-${personId}`} label="Note (optional)" placeholder="e.g. Asked for part of it for school fees" value={v.note} onChange={(e) => setV((n) => ({ ...n, note: e.target.value }))} />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : `Save: paid ${name}`}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <FormError>{error}</FormError>
      </div>
    </form>
  );
}

/** "Pay now" for a pay-as-you-go worker: amount, what for, date (any past day), how. */
export function PayLabourButton({ personId, name, usual, today }: { personId: string; name: string; usual: string; today: string }) {
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(newEntryId);
  const fresh = () => ({ amount: usual, forWhat: "", paidOn: today, method: "cash" as "transfer" | "cash" | "other", note: "" });
  const [v, setV] = useState(fresh);
  const { pending, error, submit } = useSubmit(payLabourAction, () => {
    setOpen(false);
    setId(newEntryId());
    setV(fresh());
  });

  if (!open) {
    return (
      <Button type="button" size="lg" className="justify-self-end" onClick={() => setOpen(true)} aria-label={`Pay ${name} now`}>
        <Check /> Pay now
      </Button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({ id, personId, ...v });
      }}
      className="col-span-full grid gap-3 rounded-xl border bg-canvas p-3 animate-in fade-in slide-in-from-top-2 duration-300 sm:grid-cols-2"
    >
      <FormField id={`lab-amt-${personId}`} label="Amount paid (₦)" inputMode="decimal" value={v.amount} onChange={(e) => setV((n) => ({ ...n, amount: e.target.value }))} />
      <FormField id={`lab-for-${personId}`} label="For what (optional)" placeholder="e.g. 3 days weeding" value={v.forWhat} onChange={(e) => setV((n) => ({ ...n, forWhat: e.target.value }))} />
      <FormField id={`lab-date-${personId}`} label="Paid on" type="date" max={today} value={v.paidOn} onChange={(e) => setV((n) => ({ ...n, paidOn: e.target.value }))} />
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-[15px] font-semibold">How</legend>
        <div className="flex gap-1.5">
          {(["cash", "transfer"] as const).map((m) => (
            <label key={m} className={`flex h-11 cursor-pointer items-center rounded-lg border px-3 font-semibold has-focus-visible:ring-3 has-focus-visible:ring-ring/50 ${v.method === m ? "border-forest bg-white text-forest" : "border-input bg-white/60 text-muted-foreground"}`}>
              <input type="radio" name={`lab-m-${personId}`} value={m} checked={v.method === m} onChange={() => setV((n) => ({ ...n, method: m }))} className="sr-only" />
              {m === "transfer" ? "Transfer" : "Cash"}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-2 sm:col-span-2">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? "Saving…" : `Save: paid ${name}`}
        </Button>
        <Button type="button" size="lg" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <FormError>{error}</FormError>
      </div>
    </form>
  );
}
