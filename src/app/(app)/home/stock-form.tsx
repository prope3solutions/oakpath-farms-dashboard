"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { ChoiceCards, EntryHeader, newEntryId, NoteField, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { withUnit } from "@/lib/money";
import { newItemSchema, stockMovementSchema } from "@/lib/validation";
import { createInventoryItem, recordStockMovement, type SaveResult } from "./actions";

export type StockItem = { id: string; name: string; unit: string; onHand: number; isLow: boolean };

type Values = z.input<typeof stockMovementSchema>;
type Parsed = z.output<typeof stockMovementSchema>;

export function StockForm({ kind, items, canAddItems }: { kind: "in" | "out"; items: StockItem[]; canAddItems: boolean }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Extract<SaveResult, { ok: true }>>();
  const [error, setError] = useState<string>();
  const [filter, setFilter] = useState("");
  const form = useForm<Values, unknown, Parsed>({
    resolver: zodResolver(stockMovementSchema),
    defaultValues: { id: newEntryId(), kind, itemId: undefined, quantity: "", note: "" },
  });

  const [itemId, typedQuantity] = useWatch({ control: form.control, name: ["itemId", "quantity"] });
  const typedQty = Number(typedQuantity);
  const selected = items.find((i) => i.id === itemId);
  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f ? items.filter((i) => i.name.toLowerCase().includes(f)) : items;
    // Keep the chosen item visible even when it doesn't match the search.
    return selected && !list.includes(selected) ? [selected, ...list] : list;
  }, [filter, items, selected]);

  // The server checks the raw typed values again, so send those (not the parsed numbers).
  const onSubmit = form.handleSubmit(() => {
    setError(undefined);
    startTransition(async () => {
      const result = await recordStockMovement(form.getValues());
      if (result.ok) setSaved(result);
      else setError(result.error);
    });
  });

  const title = kind === "in" ? "Add stock in" : "Take stock out";

  if (saved) {
    return (
      <>
        <EntryHeader title={title} />
        <SavedPanel
          message={saved.message}
          detail={saved.detail}
          againLabel={kind === "in" ? "Add more stock" : "Take out more"}
          onAgain={() => {
            form.reset({ id: newEntryId(), kind, itemId: undefined, quantity: "", note: "" });
            setFilter("");
            setSaved(undefined);
          }}
        />
      </>
    );
  }

  const errors = form.formState.errors;
  return (
    <>
      <EntryHeader
        title={title}
        intro={kind === "in" ? "Something arrived at the farm or store." : "Something was used, given out or moved."}
      />

      {items.length === 0 ? (
        <p className="mb-4 rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">
          {canAddItems ? "No items yet. Add the first one below." : "No items have been set up yet. Ask the owner to add them."}
        </p>
      ) : null}

      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        {items.length > 8 ? (
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Find an item"
              aria-label="Find an item"
              className="h-12 w-full rounded-xl border border-input bg-white pr-3 pl-10 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
        ) : null}

        {items.length > 0 ? (
          <ChoiceCards
            legend="Which item?"
            register={form.register("itemId")}
            error={errors.itemId?.message}
            choices={shown.map((i) => ({
              value: i.id,
              label: i.name,
              sub: `${withUnit(i.onHand, i.unit)} in stock${i.isLow ? " · running low" : ""}`,
              warn: i.isLow,
            }))}
          />
        ) : null}

        {canAddItems ? <AddItem onAdded={(id) => form.setValue("itemId", id, { shouldValidate: true })} /> : null}

        {items.length > 0 ? (
          <>
            <FormField
              id="quantity"
              label={selected ? `How many ${selected.unit}?` : "How many?"}
              inputMode="decimal"
              autoComplete="off"
              className="h-14 text-xl font-semibold"
              error={errors.quantity?.message}
              hint={
                kind === "out" && selected && typedQty > selected.onHand
                  ? `Only ${withUnit(selected.onHand, selected.unit)} recorded in stock. Check the number, or save anyway if the count is off.`
                  : undefined
              }
              {...form.register("quantity")}
            />
            <NoteField
              id="note"
              register={form.register("note")}
              placeholder={kind === "in" ? "e.g. Delivered by supplier, invoice 204" : "e.g. Fed to layer house 1"}
            />
            <FormError>{error}</FormError>
            <SaveBar pending={pending} label={kind === "in" ? "Save stock in" : "Save stock out"} />
          </>
        ) : null}
      </form>
    </>
  );
}

/** Owners and managers can add a missing item without leaving the screen. */
function AddItem({ onAdded }: { onAdded: (id: string) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const form = useForm<z.input<typeof newItemSchema>, unknown, z.output<typeof newItemSchema>>({
    resolver: zodResolver(newItemSchema),
    defaultValues: { name: "", unit: "", reorderLevel: "" },
  });

  if (!open) {
    return (
      <Button type="button" variant="outline" size="touch" onClick={() => setOpen(true)}>
        <Plus /> Add a new item
      </Button>
    );
  }

  const save = form.handleSubmit(() => {
    setError(undefined);
    startTransition(async () => {
      const result = await createInventoryItem(form.getValues());
      if (!result.ok) return setError(result.error);
      router.refresh();
      onAdded(result.id);
      form.reset();
      setOpen(false);
    });
  });

  const errors = form.formState.errors;
  // Not a nested <form>: this sits inside the stock form, so it saves on its own button.
  return (
    <div className="grid gap-4 rounded-2xl border-2 border-dashed border-input bg-white p-4">
      <p className="font-semibold">New item</p>
      <FormField id="item-name" label="Name" placeholder="e.g. Layer mash" error={errors.name?.message} {...form.register("name")} />
      <FormField id="item-unit" label="Counted in" placeholder="e.g. 25 kg bags" error={errors.unit?.message} {...form.register("unit")} />
      <FormField
        id="item-reorder"
        label="Warn me when stock falls to (optional)"
        inputMode="decimal"
        placeholder="e.g. 20"
        error={errors.reorderLevel?.message}
        {...form.register("reorderLevel")}
      />
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        <Button type="button" size="touch" disabled={pending} onClick={save}>
          {pending ? "Adding…" : "Add item"}
        </Button>
        <Button type="button" size="touch" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
