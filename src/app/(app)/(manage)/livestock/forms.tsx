"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, FormOk, SelectField, TextAreaField } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { feedStagesFor } from "@/lib/feed-stages";
import { livestockSchema } from "@/lib/validation";
import { createGroupAction, updateGroupAction } from "./actions";

type Values = z.input<typeof livestockSchema>;
const empty: Values = { name: "", kind: "", headCount: "", status: "healthy", notes: "", feedStage: "" };

/** Add or edit a group. `onSaved` runs after a successful save (e.g. to close a popup). */
export function GroupForm({ group, onSaved }: { group?: { id: string } & Values; onSaved?: () => void }) {
  const form = useForm<Values>({ resolver: zodResolver(livestockSchema), defaultValues: group ?? empty });
  const { pending, error, message, submit } = useSubmit(
    group ? updateGroupAction.bind(null, group.id) : createGroupAction,
    () => {
      if (!group) form.reset(empty);
      onSaved?.();
    },
  );
  const e = form.formState.errors;
  const [kind, name, feedStage] = useWatch({ control: form.control, name: ["kind", "name", "feedStage"] });
  const stages = feedStagesFor(kind ?? "", name ?? "");
  return (
    <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="g-name" label="Group name" placeholder="e.g. Layer house 1" error={e.name?.message} {...form.register("name")} />
        <FormField id="g-kind" label="Animals" placeholder="e.g. Layers, Goats, Catfish" error={e.kind?.message} {...form.register("kind")} />
        <FormField id="g-count" label="How many" inputMode="numeric" placeholder="e.g. 1800" error={e.headCount?.message} {...form.register("headCount")} />
        <SelectField
          id="g-status"
          label="Status"
          options={[
            { value: "healthy", label: "Healthy" },
            { value: "watch", label: "Watch" },
            { value: "attention", label: "Needs attention" },
          ]}
          {...form.register("status")}
        />
      </div>
      {stages.length || feedStage ? (
        <SelectField
          id="g-feed"
          label="Feed now"
          placeholder="Not set"
          options={[...stages.map((x) => ({ value: x.value, label: x.hint ? `${x.value} (${x.hint})` : x.value })), ...(feedStage && !stages.some((x) => x.value === feedStage) ? [{ value: feedStage, label: feedStage }] : [])]}
          {...form.register("feedStage")}
        />
      ) : null}
      <TextAreaField id="g-notes" label="Key figure or notes (optional)" placeholder="e.g. Lay rate 82%" error={e.notes?.message} {...form.register("notes")} />
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : group ? "Save changes" : "Add group"}
      </Button>
    </form>
  );
}
