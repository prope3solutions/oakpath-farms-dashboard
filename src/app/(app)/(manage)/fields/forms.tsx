"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, FormOk, SelectField, TextAreaField } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { fieldSchema, workLogSchema } from "@/lib/validation";
import { createFieldAction, logFieldWorkAction, updateFieldAction } from "./actions";

type Values = z.input<typeof fieldSchema>;
export type FieldInput = { id: string } & Values;

export const STAGE_OPTIONS = [
  { value: "growing", label: "Growing" },
  { value: "ready", label: "Ready to harvest" },
  { value: "fallow", label: "Fallow (resting)" },
  { value: "attention", label: "Needs attention" },
];

const empty: Values = { name: "", crop: "", area: "", stage: "growing", plantedOn: "", harvestOn: "", issue: "" };

export function FieldForm({ field }: { field?: FieldInput }) {
  const form = useForm<Values, unknown, z.output<typeof fieldSchema>>({
    resolver: zodResolver(fieldSchema),
    defaultValues: field ?? empty,
  });
  const stage = useWatch({ control: form.control, name: "stage" });
  const { pending, error, message, submit } = useSubmit(
    field ? updateFieldAction.bind(null, field.id) : createFieldAction,
    () => !field && form.reset(empty),
  );
  const e = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="f-name" label="Field name or code" placeholder="e.g. A1" error={e.name?.message} {...form.register("name")} />
        <FormField id="f-crop" label="Crop (optional)" placeholder="e.g. Maize" error={e.crop?.message} {...form.register("crop")} />
        <FormField id="f-area" label="Size in hectares (optional)" inputMode="decimal" placeholder="e.g. 4.2" error={e.area?.message} {...form.register("area")} />
        <SelectField id="f-stage" label="Stage" options={STAGE_OPTIONS} {...form.register("stage")} />
        <FormField id="f-planted" label="Planted on (optional)" type="date" error={e.plantedOn?.message} {...form.register("plantedOn")} />
        <FormField id="f-harvest" label="Expected harvest (optional)" type="date" error={e.harvestOn?.message} {...form.register("harvestOn")} />
      </div>
      {stage === "attention" ? (
        <TextAreaField id="f-issue" label="What is wrong?" placeholder="e.g. Drip line fault on the north rows" error={e.issue?.message} {...form.register("issue")} />
      ) : null}
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : field ? "Save changes" : "Add field"}
      </Button>
    </form>
  );
}

export function WorkLogForm({ fieldId }: { fieldId: string }) {
  const form = useForm<z.input<typeof workLogSchema>>({ resolver: zodResolver(workLogSchema), defaultValues: { title: "" } });
  const { pending, error, message, submit } = useSubmit(logFieldWorkAction.bind(null, fieldId), () => form.reset({ title: "" }));
  return (
    <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-3">
      <FormField id="work" label="What was done?" placeholder="e.g. Weeding completed" error={form.formState.errors.title?.message} {...form.register("title")} />
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : "Log work"}
      </Button>
    </form>
  );
}
