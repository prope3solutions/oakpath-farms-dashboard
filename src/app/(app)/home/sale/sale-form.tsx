"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { EntryDate } from "@/components/entry-date";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { EntryHeader, issuesByPath, LineNumber, newEntryId, PickCard, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { naira, parseNairaToKobo } from "@/lib/money";
import { newProductSchema, saleOrderSchema } from "@/lib/validation";
import { type BatchResult, createProduct, recordSaleOrder } from "../actions";

export type Product = { id: string; name: string; unit: string; priceKobo: number };

type Line = { id: string; quantity: string; unitPrice: string };

const koboToInput = (k: number) => (k % 100 === 0 ? String(k / 100) : (k / 100).toFixed(2));

/**
 * One order: tick one or several products, how many of each and the price.
 * With `onClose` the form runs inside a popup (owner and manager screens).
 */
export function SaleForm({ products, canAddProducts, onClose }: { products: Product[]; canAddProducts: boolean; onClose?: () => void }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Extract<BatchResult, { ok: true }>>();
  const [error, setError] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [orderId, setOrderId] = useState(newEntryId);
  const [lines, setLines] = useState<Map<string, Line>>(new Map());
  const [payment, setPayment] = useState<"paid" | "later">("paid");
  const [customer, setCustomer] = useState("");
  const [date, setDate] = useState("");
  const [lastPicked, setLastPicked] = useState<string>();
  // Products added from this screen, until the page data refreshes.
  const [added, setAdded] = useState<Product[]>([]);
  const all = [...products, ...added.filter((a) => !products.some((p) => p.id === a.id))];

  const pick = (p: Product) => {
    const next = new Map(lines);
    if (next.has(p.id)) next.delete(p.id);
    else {
      next.set(p.id, { id: newEntryId(), quantity: "", unitPrice: koboToInput(p.priceKobo) });
      setLastPicked(p.id);
    }
    setLines(next);
  };
  const edit = (productId: string, change: Partial<Line>) => {
    const next = new Map(lines);
    const l = next.get(productId);
    if (l) next.set(productId, { ...l, ...change });
    setLines(next);
  };

  const lineTotal = (l: Line) => {
    const q = Number(l.quantity);
    const price = parseNairaToKobo(l.unitPrice);
    return q > 0 && price !== null ? Math.round(q * price) : null;
  };
  const totals = [...lines.values()].map(lineTotal);
  const total = totals.length && totals.every((t) => t !== null) ? totals.reduce<number>((a, b) => a + (b ?? 0), 0) : null;

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(undefined);
    const payload = {
      id: orderId,
      customer,
      payment,
      date,
      lines: [...lines.entries()].map(([productId, l]) => ({ id: l.id, productId, quantity: l.quantity, unitPrice: l.unitPrice })),
    };
    const check = saleOrderSchema.safeParse(payload);
    if (!check.success) {
      setErrors(issuesByPath(check.error.issues));
      if (lines.size === 0) setError("Tick what you sold.");
      return;
    }
    setErrors({});
    startTransition(async () => {
      const result = await recordSaleOrder(payload);
      if (result.ok) setSaved(result);
      else setError(result.error);
    });
  };

  const reset = () => {
    setOrderId(newEntryId());
    setLines(new Map());
    setPayment("paid");
    setCustomer("");
    setDate("");
    setSaved(undefined);
  };

  if (saved) {
    return (
      <>
        {onClose ? null : <EntryHeader title="Record sale" />}
        <SavedPanel
          message={saved.message}
          detail={
            <ul className="mt-1 grid gap-0.5">
              {saved.lines.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          }
          againLabel="Record another sale"
          onAgain={reset}
          onDone={onClose}
        />
      </>
    );
  }

  const index = new Map([...lines.keys()].map((k, i) => [k, i]));
  return (
    <>
      {onClose ? null : <EntryHeader title="Record sale" intro="What the farm sold. Tick one or more products." />}
      {all.length === 0 ? (
        <p className="mb-4 rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">
          {canAddProducts ? "No products yet. Add the first one below." : "No products have been set up yet. Ask the owner to add them."}
        </p>
      ) : null}
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        {all.length > 0 ? (
          <fieldset className="grid gap-2">
            <legend className="mb-2 text-[15px] font-semibold">What did you sell?</legend>
            {all.map((p) => {
              const line = lines.get(p.id);
              const n = index.get(p.id) ?? -1;
              const t = line ? lineTotal(line) : null;
              return (
                <PickCard key={p.id} label={p.name} sub={`${naira(p.priceKobo)} / ${p.unit}`} checked={Boolean(line)} onToggle={() => pick(p)}>
                  {line ? (
                    <div className="grid gap-2">
                      <div className="grid grid-cols-2 gap-2">
                        <LineNumber
                          id={`qty-${p.id}`}
                          label={`How many (${p.unit})?`}
                          value={line.quantity}
                          onChange={(v) => edit(p.id, { quantity: v })}
                          autoFocus={lastPicked === p.id}
                          error={errors[`lines.${n}.quantity`]}
                        />
                        <LineNumber
                          id={`price-${p.id}`}
                          label="Price each (₦)"
                          value={line.unitPrice}
                          onChange={(v) => edit(p.id, { unitPrice: v })}
                          error={errors[`lines.${n}.unitPrice`]}
                        />
                      </div>
                      <p className="text-right text-sm font-semibold tabular">{t !== null ? naira(t) : ""}</p>
                    </div>
                  ) : null}
                </PickCard>
              );
            })}
          </fieldset>
        ) : null}
        {canAddProducts ? (
          <AddProduct
            onAdded={(p) => {
              setAdded((a) => [...a, p]);
              pick(p);
            }}
          />
        ) : null}
        {all.length > 0 ? (
          <>
            <p className="flex items-baseline justify-between rounded-xl bg-tint px-4 py-3 font-semibold" aria-live="polite">
              <span>Total{lines.size > 1 ? ` (${lines.size} products)` : ""}</span>
              <span className="text-xl tabular">{total !== null ? naira(total) : "—"}</span>
            </p>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-[15px] font-semibold">Has the customer paid?</legend>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ["paid", "Paid now"],
                    ["later", "Will pay later"],
                  ] as const
                ).map(([v, label]) => (
                  <label
                    key={v}
                    className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-white px-3.5 py-2.5 font-semibold has-checked:border-forest has-checked:bg-tint has-focus-visible:outline-3 has-focus-visible:outline-forest-2"
                  >
                    <input type="radio" name="payment" value={v} checked={payment === v} onChange={() => setPayment(v)} className="size-5 accent-[var(--forest)]" />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <FormField
              id="customer"
              label="Customer (optional)"
              autoComplete="off"
              placeholder="e.g. FreshLine Supermarket"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
            />
            <EntryDate value={date} onChange={setDate} />
            <FormError>{error}</FormError>
            <SaveBar pending={pending} label="Save sale" />
          </>
        ) : null}
      </form>
    </>
  );
}

function AddProduct({ onAdded }: { onAdded: (p: Product) => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const form = useForm<z.input<typeof newProductSchema>, unknown, z.output<typeof newProductSchema>>({
    resolver: zodResolver(newProductSchema),
    defaultValues: { name: "", unit: "", price: "" },
  });
  if (!open) {
    return (
      <Button type="button" variant="outline" size="touch" onClick={() => setOpen(true)}>
        <Plus /> Add a new product
      </Button>
    );
  }
  const save = form.handleSubmit(() => {
    setError(undefined);
    startTransition(async () => {
      const values = form.getValues();
      const result = await createProduct(values);
      if (!result.ok) return setError(result.error);
      router.refresh();
      onAdded({ id: result.id, name: values.name.trim(), unit: values.unit.trim(), priceKobo: parseNairaToKobo(values.price) ?? 0 });
      form.reset();
      setOpen(false);
    });
  });
  const errors = form.formState.errors;
  return (
    <div className="grid gap-4 rounded-2xl border-2 border-dashed border-input bg-white p-4">
      <p className="font-semibold">New product</p>
      <FormField id="product-name" label="Name" placeholder="e.g. Eggs" error={errors.name?.message} {...form.register("name")} />
      <FormField id="product-unit" label="Sold by the" placeholder="e.g. crate of 30" error={errors.unit?.message} {...form.register("unit")} />
      <FormField id="product-price" label="Usual price (₦)" inputMode="decimal" placeholder="e.g. 4800" error={errors.price?.message} {...form.register("price")} />
      <FormError>{error}</FormError>
      <div className="flex gap-2">
        <Button type="button" size="touch" disabled={pending} onClick={save}>
          {pending ? "Adding…" : "Add product"}
        </Button>
        <Button type="button" size="touch" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
