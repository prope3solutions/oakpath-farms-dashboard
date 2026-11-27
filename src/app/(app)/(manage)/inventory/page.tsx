import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, Empty, Pill, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { qty, withUnit } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { ItemForm } from "./forms";

export const metadata: Metadata = { title: "Inventory" };

export default async function InventoryPage() {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("stock_levels", { p_farm: farm.id });
  if (error) throw new Error(error.message);
  const items = data ?? [];
  const low = items.filter((i) => i.is_low);
  const soon = items.filter((i) => !i.is_low && i.days_left !== null && i.days_left <= 14);

  return (
    <Screen>
      <PageHeader title="Inventory" subtitle="Feed, inputs and supplies, with days of stock left." />

      <StatRow>
        <Stat label="Items" value={items.length} color="#4CB04A" />
        <Stat label="Running low" value={low.length} color="#D4503A" note="At or below the warning level" />
        <Stat label="Out within 14 days" value={soon.length} color="#FFC954" note="At the current rate of use" />
        <Stat label="Out of stock" value={items.filter((i) => Number(i.on_hand) <= 0).length} color="#0D3B1E" />
      </StatRow>

      <details className="group mb-[18px] rounded-2xl border bg-card px-5 py-4 open:pb-5">
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
          <Plus className="size-5" /> Add an item
        </summary>
        <div className="mt-4 max-w-xl">
          <ItemForm />
        </div>
      </details>

      <Card title="Stock levels" aside={`${low.length} ${low.length === 1 ? "item" : "items"} at or below the warning level`}>
        {items.length === 0 ? (
          <Empty>No items yet. Add one above, or from Record work, Add stock in.</Empty>
        ) : (
          <>
            <div className="hidden grid-cols-[minmax(0,2fr)_1fr_minmax(0,1.4fr)_90px_90px] gap-4 border-b px-1 pb-2 text-xs font-semibold tracking-[.07em] text-muted-foreground uppercase md:grid">
              <span>Item</span>
              <span className="text-right">In stock</span>
              <span>Level</span>
              <span className="text-right">Days left</span>
              <span>Status</span>
            </div>
            <ul>
              {items.map((x) => {
                const onHand = Number(x.on_hand);
                const reorder = Number(x.reorder_level);
                const pct = Math.max(0, Math.min(100, reorder > 0 ? (onHand / (reorder * 2.5)) * 100 : onHand > 0 ? 100 : 0));
                return (
                  <li key={x.item_id} className="border-b last:border-b-0">
                    <Link
                      href={`/inventory/${x.item_id}`}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 rounded-lg px-1 py-3 hover:bg-canvas md:grid-cols-[minmax(0,2fr)_1fr_minmax(0,1.4fr)_90px_90px]"
                    >
                      <span className="min-w-0">
                        <b className="block truncate">{x.name}</b>
                        <span className="block text-[13px] text-muted-foreground">
                          {reorder > 0 ? `Warn at ${withUnit(reorder, x.unit)}` : "No warning level set"}
                        </span>
                      </span>
                      <span className="text-right font-semibold tabular">
                        {qty(onHand)} <span className="font-normal text-muted-foreground">{x.unit}</span>
                      </span>
                      <span className="col-span-2 h-[9px] overflow-hidden rounded-full bg-tint md:col-span-1">
                        <i className="block h-full rounded-full" style={{ width: `${pct}%`, background: x.is_low ? "#D4503A" : "#4CB04A" }} />
                      </span>
                      <span className="text-sm text-muted-foreground md:text-right md:text-base md:font-semibold md:text-foreground tabular">
                        <span className="md:hidden">Days left: </span>
                        {x.days_left ?? "–"}
                      </span>
                      <span className="justify-self-end md:justify-self-start">
                        <Pill tone={x.is_low ? "bad" : "good"}>{x.is_low ? "Low" : "Fine"}</Pill>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>
    </Screen>
  );
}
