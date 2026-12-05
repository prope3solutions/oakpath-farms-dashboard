"use client";

import { useState, useTransition } from "react";
import { FormError, FormField, SelectField } from "@/components/form-field";
import { EntryDate } from "@/components/entry-date";
import { PhotoPicker } from "@/components/photo-picker";
import { ChoiceCards, EntryHeader, issuesByPath, newEntryId, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { withUnit } from "@/lib/money";
import { medicineSchema } from "@/lib/validation";
import { giveMedicineAction, uploadPhotoAction } from "../actions";
import type { AnimalGroup } from "../data";
import type { StockItem } from "../stock-form";

// Items that sound like medicine come first in the list.
const DRUG = /medic|drug|antibiotic|vitamin|vaccine|dewormer|deworm|coccid|tonic|electrolyte|oxy|tylo|enro|amprol/i;

const blank = () => ({ id: newEntryId(), title: "", reason: "", itemId: "", quantity: "", note: "", date: "" });

/** Treated a sick pen? Say which animals, which medicine, and why. Not on any schedule. */
export function MedicineForm({ groups, items, today, maxBack }: { groups: AnimalGroup[]; items: StockItem[]; today: string; maxBack: number }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<string>();
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [groupId, setGroupId] = useState("");
  const [v, setV] = useState(blank);
  const [photo, setPhoto] = useState<string | null>(null);
  const set = (k: keyof ReturnType<typeof blank>) => (e: { target: { value: string } }) => setV((now) => ({ ...now, [k]: e.target.value }));
  const group = groups.find((g) => g.id === groupId);
  const item = items.find((i) => i.id === v.itemId);
  const options = [...items].sort((a, b) => Number(DRUG.test(b.name)) - Number(DRUG.test(a.name)) || a.name.localeCompare(b.name));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    const payload = { ...v, groupId };
    const check = medicineSchema.safeParse(payload);
    if (!check.success) return setErrors(issuesByPath(check.error.issues));
    setErrors({});
    startTransition(async () => {
      const r = await giveMedicineAction(payload, photo ?? undefined);
      if (r.ok) setSaved(`${v.title} for ${group?.name ?? "the group"}`);
      else setError(r.error);
    });
  };

  if (saved) {
    return (
      <>
        <EntryHeader title="Medicine" />
        <SavedPanel
          message="Medicine saved"
          detail={<p className="mt-1">{saved}</p>}
          againLabel="Record more medicine"
          onAgain={() => {
            setV(blank());
            setGroupId("");
            setPhoto(null);
            setSaved(undefined);
          }}
        />
      </>
    );
  }

  if (groups.length === 0) {
    return (
      <>
        <EntryHeader title="Medicine" />
        <p className="rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">No pens, ponds or batches have been set up yet. Ask the owner to add them under Livestock.</p>
      </>
    );
  }

  return (
    <>
      <EntryHeader title="Medicine" intro="Treated a sick pen or gave medicine? Write it down here." />
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <ChoiceCards
          legend="Which animals?"
          error={errors.groupId}
          register={{
            name: "groupId",
            onBlur: async () => {},
            ref: () => {},
            onChange: async (e: { target: { value: string } }) => setGroupId(e.target.value),
          }}
          choices={groups.map((g) => ({ value: g.id, label: g.name, sub: `${g.kind} · ${g.headCount.toLocaleString("en-NG")} now` }))}
        />

        {group ? (
          <>
            <SelectField
              id="m-item"
              label="Medicine from stock (optional)"
              placeholder="Not from stock"
              value={v.itemId}
              onChange={(e) => {
                const next = items.find((i) => i.id === e.target.value);
                setV((now) => ({ ...now, itemId: e.target.value, title: next && !now.title ? next.name : now.title }));
              }}
              options={options.map((i) => ({ value: i.id, label: `${i.name} (${withUnit(i.onHand, i.unit)} in stock)` }))}
            />
            <FormField id="m-title" label="Which medicine?" placeholder="e.g. Oxytetracycline" className="h-14 text-xl font-semibold" value={v.title} onChange={set("title")} error={errors.title} />
            {item ? (
              <FormField
                id="m-qty"
                label={`How many ${item.unit}?`}
                inputMode="decimal"
                autoComplete="off"
                className="h-14 text-xl font-semibold"
                value={v.quantity}
                onChange={set("quantity")}
                error={errors.quantity}
                hint="This comes out of stock automatically."
              />
            ) : null}
            <FormField id="m-reason" label="What for? (optional)" placeholder="e.g. Coughing, loose droppings" value={v.reason} onChange={set("reason")} error={errors.reason} />
            <EntryDate value={v.date} onChange={(d) => setV((now) => ({ ...now, date: d }))} today={today} maxBack={maxBack} />
            <PhotoPicker label="Photo (optional): the bottle or the sick animal" upload={uploadPhotoAction} onChange={setPhoto} />
            <FormError>{error}</FormError>
            <SaveBar pending={pending} label="Save medicine" />
          </>
        ) : null}
      </form>
    </>
  );
}
