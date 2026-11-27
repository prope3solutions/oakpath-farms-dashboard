"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, FormOk } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { newItemSchema, stockCountSchema } from "@/lib/validation";
import { createItemAction, recordCountAction, updateItemAction } from "./actions";

type ItemValues = z.input<typeof newItemSchema>;

/** Add or edit an inventory item. */
export function ItemForm({ item }: { item?: { id: string; name: string; unit: string; reorderLevel: number } }) {
  const form = useForm<ItemValues, unknown, z.output<typeof newItemSchema>>({
    resolver: zodResolver(newItemSchema),
    defaultValues: item ? { name: item.name, unit: item.unit, reorderLevel: String(item.reorderLevel) } : { name: "", unit: "", reorderLevel: "" },
  });
  const { pending, error, message, submit } = useSubmit(
    item ? updateItemAction.bind(null, item.id) : createItemAction,
    () => !item && form.reset(),
  );
  const errors = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-4">
      <FormField id="name" label="Name" placeholder="e.g. Layer mash" error={errors.name?.message} {...form.register("name")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="unit" label="Counted in" placeholder="e.g. 25 kg bags" error={errors.unit?.message} {...form.register("unit")} />
        <FormField id="reorderLevel" label="Warn when stock falls to" inputMode="decimal" placeholder="e.g. 20"
          error={errors.reorderLevel?.message} {...form.register("reorderLevel")} />
      </div>
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : item ? "Save changes" : "Add item"}
      </Button>
    </form>
  );
}

/** Stock count: enter what is physically there. */
export function CountForm({ itemId, unit }: { itemId: string; unit: string }) {
  const form = useForm<z.input<typeof stockCountSchema>, unknown, z.output<typeof stockCountSchema>>({
    resolver: zodResolver(stockCountSchema),
    defaultValues: { counted: "", note: "" },
  });
  const { pending, error, message, submit } = useSubmit(recordCountAction.bind(null, itemId), () => form.reset());
  const errors = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-4">
      <FormField id="counted" label={`How many did you count (${unit})?`} inputMode="decimal" autoComplete="off"
        className="h-12 text-lg font-semibold" error={errors.counted?.message} {...form.register("counted")} />
      <FormField id="count-note" label="Note (optional)" placeholder="e.g. Monthly count, store room" {...form.register("note")} />
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Saving…" : "Save count"}
      </Button>
    </form>
  );
}
