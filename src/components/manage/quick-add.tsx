"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExpenseForm } from "@/app/(app)/home/expense/expense-form";
import { type Product, SaleForm } from "@/app/(app)/home/sale/sale-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/** Opens a form in a popup and refreshes the page behind it when closed. */
function usePopup() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // A fresh form each time it opens.
  const [key, setKey] = useState(0);
  const onOpenChange = (next: boolean) => {
    if (next) setKey((k) => k + 1);
    else router.refresh();
    setOpen(next);
  };
  return { open, key, onOpenChange, close: () => onOpenChange(false) };
}

export function ExpenseQuickAdd({ categories }: { categories: string[] }) {
  const p = usePopup();
  return (
    <>
      <Button size="lg" onClick={() => p.onOpenChange(true)}>
        <Plus /> Add expense
      </Button>
      <Dialog open={p.open} onOpenChange={p.onOpenChange} title="Add expense" description="Money the farm paid out.">
        <ExpenseForm key={p.key} categories={categories} onClose={p.close} />
      </Dialog>
    </>
  );
}

export function SaleQuickAdd({ products, canAddProducts }: { products: Product[]; canAddProducts: boolean }) {
  const p = usePopup();
  return (
    <>
      <Button size="lg" onClick={() => p.onOpenChange(true)}>
        <Plus /> New order
      </Button>
      <Dialog open={p.open} onOpenChange={p.onOpenChange} title="New order" description="Tick one or more products.">
        <SaleForm key={p.key} products={products} canAddProducts={canAddProducts} onClose={p.close} />
      </Dialog>
    </>
  );
}
