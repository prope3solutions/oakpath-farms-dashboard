import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionButton } from "@/components/manage/action-button";
import { BackLink, Card, Empty, Pill, Screen, Stat, StatRow } from "@/components/manage/ui";
import { requireFarm } from "@/lib/farm";
import { withUnit } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { archiveItemAction, voidMovementAction } from "../actions";
import { CountForm, ItemForm } from "../forms";

export const metadata: Metadata = { title: "Inventory item" };

const KIND = { in: "In", out: "Out", adjust: "Count" } as const;
const UUID = /^[0-9a-f-]{36}$/i;

export default async function ItemPage({ params }: PageProps<"/inventory/[id]">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();

  const [{ data: levels }, { data: item }, { data: moves }] = await Promise.all([
    supabase.rpc("stock_levels", { p_farm: farm.id }),
    supabase.from("inventory_items").select("id, name, unit, reorder_level, deleted_at").eq("id", id).eq("farm_id", farm.id).maybeSingle(),
    supabase
      .from("stock_movements")
      .select("id, kind, quantity, note, occurred_at, deleted_at, who:profiles!stock_movements_created_by_fkey(full_name, email)")
      .eq("item_id", id)
      .eq("farm_id", farm.id)
      .order("occurred_at", { ascending: false })
      .limit(100),
  ]);
  if (!item || item.deleted_at) notFound();
  const level = levels?.find((l) => l.item_id === id);
  const onHand = Number(level?.on_hand ?? 0);
  const tz = farm.timezone;

  return (
    <Screen>
      <BackLink href="/inventory">Inventory</BackLink>
      <h1 className="mt-1 mb-5 text-[30px] leading-tight text-forest sm:text-[38px]">{item.name}</h1>

      <StatRow>
        <Stat label="In stock" value={withUnit(onHand, item.unit)} color={level?.is_low ? "#D4503A" : "#4CB04A"} note={level?.is_low ? "Running low" : undefined} />
        <Stat label="Used per day" value={withUnit(Math.round(Number(level?.used_per_day ?? 0) * 10) / 10, "")} note="Average of the last 14 days" color="#FFC954" />
        <Stat label="Days left" value={level?.days_left ?? "–"} color="#B0CB38" />
        <Stat label="Warning level" value={withUnit(Number(item.reorder_level), "")} note={item.unit} color="#0D3B1E" />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-7" title="History" aside="Newest first">
          {moves && moves.length ? (
            <ul>
              {moves.map((m) => {
                const voided = Boolean(m.deleted_at);
                const sign = m.kind === "out" ? "−" : m.kind === "in" ? "+" : Number(m.quantity) >= 0 ? "+" : "−";
                return (
                  <li key={m.id} className={`flex items-center gap-3 border-b py-3 last:border-b-0 ${voided ? "opacity-55" : ""}`}>
                    <Pill tone={m.kind === "in" ? "good" : m.kind === "out" ? "warn" : "mute"}>{KIND[m.kind]}</Pill>
                    <span className="min-w-0 flex-1">
                      <b className={`block tabular ${voided ? "line-through" : ""}`}>
                        {sign}
                        {withUnit(Math.abs(Number(m.quantity)), item.unit)}
                      </b>
                      <span className="block text-[13px] text-muted-foreground">
                        {new Date(m.occurred_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: tz })}
                        {" · "}
                        {m.who?.full_name || m.who?.email || "Setup"}
                        {m.note ? ` · ${m.note}` : ""}
                        {voided ? " · undone" : ""}
                      </span>
                    </span>
                    {!voided ? (
                      <ActionButton action={voidMovementAction.bind(null, m.id)} confirm="Undo this entry? It will no longer count toward stock." variant="ghost">
                        Undo
                      </ActionButton>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>No stock has moved for this item yet.</Empty>
          )}
        </Card>

        <div className="grid gap-[18px] lg:col-span-5">
          <Card title="Stock count">
            <p className="mb-4 text-muted-foreground">Count what is really there. The difference is saved as a correction, so the history stays complete.</p>
            <CountForm itemId={item.id} unit={item.unit} />
          </Card>
          <Card title="Edit item">
            <ItemForm item={{ id: item.id, name: item.name, unit: item.unit, reorderLevel: Number(item.reorder_level) }} />
            <div className="mt-6 border-t pt-4">
              <ActionButton action={archiveItemAction.bind(null, item.id)} confirm={`Remove ${item.name}? It will disappear from the lists. Its history is kept.`} variant="destructive" size="default">
                Remove item
              </ActionButton>
            </div>
          </Card>
        </div>
      </div>
    </Screen>
  );
}
