"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FormError, FormField, FormOk, SelectField } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { programStepSchema } from "@/lib/validation";
import { addStepAction, assignProgramAction, createProgramAction, setStepItemAction } from "./actions";

type Option = { value: string; label: string };

export function NewProgramForm() {
  const [name, setName] = useState("");
  const { pending, error, message, submit } = useSubmit(createProgramAction, () => setName(""));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit({ name });
      }}
      className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"
    >
      <FormField id="p-name" label="New program name" placeholder="e.g. Broilers, Goats" value={name} onChange={(e) => setName(e.target.value)} />
      <Button type="submit" size="touch" disabled={pending}>
        {pending ? "Adding…" : "Add program"}
      </Button>
      <div className="sm:col-span-2">
        <FormError>{error}</FormError>
        <FormOk>{message}</FormOk>
      </div>
    </form>
  );
}

type Kind = "vaccine" | "medicine" | "care";
const emptyStep = (kind: Kind) => ({ dayFrom: "", dayTo: "", title: "", route: "", remark: "", itemId: "", kind });

export function StepForm({ programId, items, kind }: { programId: string; items: Option[]; kind: "vaccine" | "medicine" }) {
  const [v, setV] = useState(emptyStep(kind));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { pending, error, message, submit } = useSubmit(addStepAction.bind(null, programId), () => setV(emptyStep(kind)));
  const set = (k: keyof ReturnType<typeof emptyStep>) => (e: { target: { value: string } }) => setV((now) => ({ ...now, [k]: e.target.value }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const check = programStepSchema.safeParse(v);
        if (!check.success) {
          setErrors(Object.fromEntries(check.error.issues.map((i) => [String(i.path[0]), i.message])));
          return;
        }
        setErrors({});
        submit(v);
      }}
      noValidate
      className="grid gap-3"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[110px_110px_1fr]">
        <FormField id={`s-from-${programId}`} label="Day of age" inputMode="numeric" placeholder="e.g. 9" value={v.dayFrom} onChange={set("dayFrom")} error={errors.dayFrom} />
        <FormField id={`s-to-${programId}`} label="Until day" inputMode="numeric" placeholder="optional" value={v.dayTo} onChange={set("dayTo")} error={errors.dayTo} />
        <div className="col-span-2 sm:col-span-1">
          <FormField id={`s-title-${programId}`} label={kind === "vaccine" ? "Which vaccine" : "What is given"} placeholder={kind === "vaccine" ? "e.g. 1st Gumboro vaccine" : "e.g. Dewormer"} value={v.title} onChange={set("title")} error={errors.title} />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-[140px_1fr_1fr]">
        <FormField id={`s-route-${programId}`} label="Route" placeholder="e.g. Oral, S/C" value={v.route} onChange={set("route")} />
        <FormField id={`s-remark-${programId}`} label="Remark" placeholder="e.g. Consult your vet" value={v.remark} onChange={set("remark")} />
        <SelectField id={`s-item-${programId}`} label="Uses from stock" placeholder="Nothing from stock" options={items} value={v.itemId} onChange={set("itemId")} />
      </div>
      {kind === "medicine" ? (
        <SelectField
          id={`s-kind-${programId}`}
          label="This is"
          options={[
            { value: "medicine", label: "Medicine (a drug, vitamins, dewormer)" },
            { value: "care", label: "Other care (a feed change, debeaking)" },
          ]}
          value={v.kind}
          onChange={set("kind")}
        />
      ) : null}
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Adding…" : "Add step"}
      </Button>
    </form>
  );
}

/** Small drop-down on a step row: which stock item it uses. Saves on change. */
export function StepItemSelect({ stepId, value, items }: { stepId: string; value: string; items: Option[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [current, setCurrent] = useState(value);
  return (
    <div className="grid gap-1">
      <select
        aria-label="Uses from stock"
        value={current}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          setCurrent(next);
          start(async () => {
            const r = await setStepItemAction(stepId, next);
            setError(r.ok ? undefined : r.error);
            router.refresh();
          });
        }}
        className="h-9 max-w-[220px] rounded-lg border border-input bg-white px-2 text-sm"
      >
        <option value="">Nothing from stock</option>
        {items.map((i) => (
          <option key={i.value} value={i.value}>
            {i.label}
          </option>
        ))}
      </select>
      {error ? <p className="text-xs text-bad">{error}</p> : null}
    </div>
  );
}

/** Which program a group follows and its hatch / arrival date. */
export function AssignForm({ groupId, programs, programId, startedOn }: { groupId: string; programs: Option[]; programId: string; startedOn: string }) {
  const [v, setV] = useState({ programId, startedOn });
  const { pending, error, message, submit } = useSubmit(assignProgramAction.bind(null, groupId));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(v);
      }}
      className="grid gap-2 sm:grid-cols-[1fr_170px_auto] sm:items-end"
    >
      <SelectField
        id={`a-prog-${groupId}`}
        label="Program"
        placeholder="No program"
        options={programs}
        value={v.programId}
        onChange={(e) => setV((now) => ({ ...now, programId: e.target.value }))}
      />
      <FormField
        id={`a-date-${groupId}`}
        label="Hatched or arrived on"
        type="date"
        value={v.startedOn}
        onChange={(e) => setV((now) => ({ ...now, startedOn: e.target.value }))}
      />
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
      <div className="sm:col-span-3">
        <FormError>{error}</FormError>
        <FormOk>{message}</FormOk>
      </div>
    </form>
  );
}
