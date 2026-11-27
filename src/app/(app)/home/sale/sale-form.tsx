"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { ChoiceCards, EntryHeader, newEntryId, SaveBar, SavedPanel } from "@/components/worker/entry-ui";
import { naira, parseNairaToKobo } from "@/lib/money";
import { newProductSchema, saleSchema } from "@/lib/validation";
import { createProduct, recordSale, type SaveResult } from "../actions";

export type Product = { id: string; name: string; unit: string; priceKobo: number };
type Values = z.input<typeof saleSchema>;

const koboToInput = (k: number) => (k % 100 === 0 ? String(k / 100) : (k / 100).toFixed(2));
const blank = (): Values => ({ id: newEntryId(), productId: undefined as unknown as string, quantity: "", unitPrice: "", customer: "", payment: "paid" });

export function SaleForm({ products, canAddProducts }: { products: Product[]; canAddProducts: boolean }) {
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<Extract<SaveResult, { ok: true }>>();
  const [error, setError] = useState<string>();
  const form = useForm<Values, unknown, z.output<typeof saleSchema>>({ resolver: zodResolver(saleSchema), defaultValues: blank() });

  const [productId, typedQty, typedPrice] = useWatch({ control: form.control, name: ["productId", "quantity", "unitPrice"] });
  const product = products.find((p) => p.id === productId);
  const quantity = Number(typedQty);
  const price = parseNairaToKobo(typedPrice ?? "");
  const total = quantity > 0 && price !== null ? Math.round(quantity * price) : null;

  const productField = form.register("productId", {
    // Fill in the product's usual price when it is picked (it can still be changed).
    onChange: (e) => {
      const p = products.find((x) => x.id === e.target.value);
      if (p) form.setValue("unitPrice", koboToInput(p.priceKobo));
    },
  });

  const onSubmit = form.handleSubmit(() => {
    setError(undefined);
    startTransition(async () => {
      const result = await recordSale(form.getValues());
      if (result.ok) setSaved({ ...result, message: `Sold ${form.getValues("quantity")} ${product?.name ?? ""}${product ? ` (${product.unit})` : ""}`, detail: `${total !== null ? naira(total) : ""} · ${result.detail ?? ""}` });
      else setError(result.error);
    });
  });

  if (saved) {
    return (
      <>
        <EntryHeader title="Record sale" />
        <SavedPanel message={saved.message} detail={saved.detail} againLabel="Record another sale" onAgain={() => { form.reset(blank()); setSaved(undefined); }} />
      </>
    );
  }

  const errors = form.formState.errors;
  return (
    <>
      <EntryHeader title="Record sale" intro="Something the farm sold." />
      {products.length === 0 ? (
        <p className="mb-4 rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">
          {canAddProducts ? "No products yet. Add the first one below." : "No products have been set up yet. Ask the owner to add them."}
        </p>
      ) : null}
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        {products.length > 0 ? (
          <ChoiceCards
            legend="What did you sell?"
            columns={2}
            register={productField}
            error={errors.productId?.message}
            choices={products.map((p) => ({ value: p.id, label: p.name, sub: `${naira(p.priceKobo)} / ${p.unit}` }))}
          />
        ) : null}
        {canAddProducts ? (
          <AddProduct
            onAdded={(p) => {
              form.setValue("productId", p.id, { shouldValidate: true });
              form.setValue("unitPrice", p.price);
            }}
          />
        ) : null}
        {products.length > 0 ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <FormField id="quantity" label={product ? `How many (${product.unit})?` : "How many?"} inputMode="decimal" autoComplete="off"
                className="h-14 text-xl font-semibold" error={errors.quantity?.message} {...form.register("quantity")} />
              <FormField id="unitPrice" label="Price each (₦)" inputMode="decimal" autoComplete="off"
                className="h-14 text-xl font-semibold" error={errors.unitPrice?.message} {...form.register("unitPrice")} />
            </div>
            <p className="flex items-baseline justify-between rounded-xl bg-tint px-4 py-3 font-semibold" aria-live="polite">
              <span>Total</span>
              <span className="text-xl tabular">{total !== null ? naira(total) : "—"}</span>
            </p>
            <ChoiceCards
              legend="Has the customer paid?"
              columns={2}
              register={form.register("payment")}
              choices={[
                { value: "paid", label: "Paid now" },
                { value: "later", label: "Will pay later" },
              ]}
            />
            <FormField id="customer" label="Customer (optional)" autoComplete="off" placeholder="e.g. FreshLine Supermarket" {...form.register("customer")} />
            <FormError>{error}</FormError>
            <SaveBar pending={pending} label="Save sale" />
          </>
        ) : null}
      </form>
    </>
  );
}

function AddProduct({ onAdded }: { onAdded: (p: { id: string; price: string }) => void }) {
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
      onAdded({ id: result.id, price: values.price });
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
        <Button type="button" size="touch" disabled={pending} onClick={save}>{pending ? "Adding…" : "Add product"}</Button>
        <Button type="button" size="touch" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </div>
  );
}
