"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { PhotoPicker } from "@/components/photo-picker";
import { EntryDate } from "@/components/entry-date";
import { ChoiceCards, EntryHeader, newEntryId, NoteField, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { naira, parseNairaToKobo } from "@/lib/money";
import { expenseSchema } from "@/lib/validation";
import { recordExpense, type SaveResult, uploadPhotoAction } from "../actions";

type Values = z.input<typeof expenseSchema>;
const OTHER = "__other__";
const blank = (): Values => ({ id: newEntryId(), category: "", description: "", amount: "", note: "", date: "" });

/**
 * Categories are free text in the database; these are just quick picks.
 * With `onClose` the form runs inside a popup (owner and manager screens).
 */
export function ExpenseForm({ categories, onClose }: { categories: string[]; onClose?: () => void }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Extract<SaveResult, { ok: true }>>();
  const [error, setError] = useState<string>();
  const [pick, setPick] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  // A new picker each time the form is cleared.
  const [photoKey, setPhotoKey] = useState(0);
  const form = useForm<Values, unknown, z.output<typeof expenseSchema>>({ resolver: zodResolver(expenseSchema), defaultValues: blank() });

  const date = useWatch({ control: form.control, name: "date" });
  const onSubmit = form.handleSubmit(() => {
    setError(undefined);
    startTransition(async () => {
      const values = form.getValues();
      const result = await recordExpense(values, photo ?? undefined);
      const kobo = parseNairaToKobo(values.amount);
      if (result.ok) setSaved({ ...result, message: `${values.description}, ${kobo !== null ? naira(kobo) : ""}`, detail: values.category });
      else setError(result.error);
    });
  });

  if (saved) {
    return (
      <>
        {onClose ? null : <EntryHeader title="Record expense" />}
        <SavedPanel message={saved.message} detail={saved.detail} againLabel="Record another expense" onDone={onClose} onAgain={() => { form.reset(blank()); setPick(""); setPhoto(null); setPhotoKey((k) => k + 1); setSaved(undefined); }} />
      </>
    );
  }

  const errors = form.formState.errors;
  const pickField = {
    name: "categoryPick",
    onBlur: async () => {},
    ref: () => {},
    onChange: async (e: { target: { value: string } }) => {
      setPick(e.target.value);
      form.setValue("category", e.target.value === OTHER ? "" : e.target.value, { shouldValidate: form.formState.isSubmitted });
    },
  };

  return (
    <>
      {onClose ? null : <EntryHeader title="Record expense" intro="Money the farm paid out." />}
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <ChoiceCards
          legend="What kind of spending?"
          columns={2}
          register={pickField}
          error={pick !== OTHER ? errors.category?.message : undefined}
          choices={[...categories.map((c) => ({ value: c, label: c })), { value: OTHER, label: "Something else" }]}
        />
        {pick === OTHER ? (
          <FormField id="category" label="Kind of spending" placeholder="e.g. Repairs" error={errors.category?.message} {...form.register("category")} />
        ) : null}
        <FormField id="description" label="What was it for?" autoComplete="off" placeholder="e.g. Diesel for generator" error={errors.description?.message} {...form.register("description")} />
        <FormField id="amount" label="How much (₦)?" inputMode="decimal" autoComplete="off" className="h-14 text-xl font-semibold" error={errors.amount?.message} {...form.register("amount")} />
        <NoteField id="note" register={form.register("note")} />
        <EntryDate value={date ?? ""} onChange={(d) => form.setValue("date", d)} />
        <PhotoPicker key={photoKey} label="Photo of the receipt (optional)" upload={uploadPhotoAction} onChange={setPhoto} />
        <FormError>{error}</FormError>
        <SaveBar pending={pending} label="Save expense" />
      </form>
    </>
  );
}
