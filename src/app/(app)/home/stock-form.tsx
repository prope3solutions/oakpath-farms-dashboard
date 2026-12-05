"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { EntryDate } from "@/components/entry-date";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { EntryHeader, issuesByPath, LineNumber, newEntryId, PickCard, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { withUnit } from "@/lib/money";
import { newItemSchema, stockBatchSchema } from "@/lib/validation";
import { type BatchResult, createInventoryItem, recordStockMovements } from "./actions";

export type StockItem = { id: string; name: string; unit: string; onHand: number; isLow: boolean };

type Line = { id: string; quantity: string };

/** Pick one or several items, type how many of each, save once. */
export function StockForm({ kind, items, canAddItems }: { kind: "in" | "out"; items: StockItem[]; canAddItems: boolean }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Extract<BatchResult, { ok: true }>>();
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState("");
  // Picked items, in the order they were ticked: itemId -> line.
  const [lines, setLines] = useState<Map<string, Line>>(new Map());
  const [note, setNote] = useState("");
  const [date, setDate] = useState("");
  const [lastPicked, setLastPicked] = useState<string>();

  const shown = useMemo(() => {
    const f = filter.trim().toLowerCase();
    const list = f ? items.filter((i) => i.name.toLowerCase().includes(f)) : items;
    // Keep picked items visible even when they don't match the search.
    const picked = items.filter((i) => lines.has(i.id) && !list.includes(i));
    return [...picked, ...list];
  }, [filter, items, lines]);

  const toggle = (itemId: string) => {
    const next = new Map(lines);
    if (next.has(itemId)) next.delete(itemId);
    else {
      next.set(itemId, { id: newEntryId(), quantity: "" });
      setLastPicked(itemId);
    }
    setLines(next);
  };
  const setQty = (itemId: string, quantity: string) => {
    const next = new Map(lines);
    const l = next.get(itemId);
    if (l) next.set(itemId, { ...l, quantity });
    setLines(next);
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    const payload = { kind, note, date, lines: [...lines.entries()].map(([itemId, l]) => ({ id: l.id, itemId, quantity: l.quantity })) };
    const check = stockBatchSchema.safeParse(payload);
    if (!check.success) {
      setErrors(issuesByPath(check.error.issues));
      if (lines.size === 0) setError("Tick at least one item.");
      return;
    }
    setErrors({});
    startTransition(async () => {
      // The server checks the raw typed values again.
      const result = await recordStockMovements(payload);
      if (result.ok) setSaved(result);
      else setError(result.error);
    });
  };

  const title = kind === "in" ? "Add stock in" : "Take stock out";

  if (saved) {
    return (
      <>
        <EntryHeader title={title} />
        <SavedPanel
          message={saved.message}
          detail={
            <ul className="mt-1 grid gap-0.5">
              {saved.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          }
          againLabel={kind === "in" ? "Add more stock" : "Take out more"}
          onAgain={() => {
            setLines(new Map());
            setNote("");
            setDate("");
            setFilter("");
            setSaved(undefined);
          }}
        />
      </>
    );
  }

  const count = lines.size;
  const index = new Map([...lines.keys()].map((k, i) => [k, i]));
  return (
    <>
      <EntryHeader
        title={title}
        intro={kind === "in" ? "Something arrived at the farm or store. Tick one or more items." : "Something was used, given out or moved. Tick one or more items."}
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
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-[15px] font-semibold">Which items?</legend>
            {shown.map((i) => {
              const line = lines.get(i.id);
              const n = index.get(i.id) ?? -1;
              const typed = Number(line?.quantity);
              return (
                <PickCard
                  key={i.id}
                  label={i.name}
                  sub={`${withUnit(i.onHand, i.unit)} in stock${i.isLow ? " · running low" : ""}`}
                  warn={i.isLow}
                  checked={Boolean(line)}
                  onToggle={() => toggle(i.id)}
                >
                  {line ? (
                    <LineNumber
                      id={`qty-${i.id}`}
                      label={`How many ${i.unit}?`}
                      value={line.quantity}
                      onChange={(v) => setQty(i.id, v)}
                      autoFocus={lastPicked === i.id}
                      error={errors[`lines.${n}.quantity`]}
                      hint={
                        kind === "out" && typed > i.onHand
                          ? `Only ${withUnit(i.onHand, i.unit)} recorded in stock. Check the number, or save anyway if the count is off.`
                          : undefined
                      }
                    />
                  ) : null}
                </PickCard>
              );
            })}
          </fieldset>
        ) : null}

        {canAddItems ? <AddItem onAdded={(id) => toggle(id)} /> : null}

        {items.length > 0 ? (
          <>
            <div className="grid gap-1.5">
              <label htmlFor="note" className="text-[15px] font-semibold">
                Note (optional)
              </label>
              <textarea
                id="note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={kind === "in" ? "e.g. Delivered by supplier, invoice 204" : "e.g. Fed to layer house 1"}
                className="min-h-20 w-full rounded-lg border border-input bg-white px-3 py-2.5 text-base outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </div>
            <EntryDate value={date} onChange={setDate} />
            <FormError>{error}</FormError>
            <SaveBar pending={pending} label={`${kind === "in" ? "Save stock in" : "Save stock out"}${count > 1 ? ` (${count} items)` : ""}`} />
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
