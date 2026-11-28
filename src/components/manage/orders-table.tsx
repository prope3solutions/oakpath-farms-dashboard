import { ActionButton } from "@/components/manage/action-button";
import { Pill, type PillTone } from "@/components/manage/ui";
import { naira, qty } from "@/lib/money";
import { setSaleStatusAction, voidSaleAction } from "@/app/(app)/(manage)/sales/actions";

export type OrderRow = {
  id: string;
  customer_name: string | null;
  quantity: number;
  amount_kobo: number;
  status: string;
  sold_on: string;
  due_on: string | null;
  product: { name: string; unit: string } | null;
};

const LABEL: Record<string, string> = { pending: "Not paid", overdue: "Overdue", paid: "Paid", delivered: "Delivered" };
const TONE: Record<string, PillTone> = { pending: "warn", overdue: "bad", paid: "good", delivered: "mute" };

// One column template shared by the heading row and every order row.
const COLS = "md:grid-cols-[minmax(0,1.5fr)_minmax(0,1.3fr)_120px_110px_110px_200px]";

function daysAgo(iso: string, today: string) {
  const n = Math.round((Date.parse(today) - Date.parse(iso)) / 86400000);
  return n <= 0 ? "Today" : n === 1 ? "Yesterday" : `${n} days ago`;
}

/** Orders as a table with headings on desktop; stacked rows on a phone. */
export function OrdersTable({ rows, today }: { rows: OrderRow[]; today: string }) {
  return (
    <div role="table" aria-label="Orders" className="text-[14.5px]">
      <div role="row" className={`hidden gap-x-4 border-b px-3 pb-2 text-[12px] font-semibold tracking-wide text-muted-foreground uppercase md:grid ${COLS}`}>
        <span role="columnheader">Customer</span>
        <span role="columnheader">Product</span>
        <span role="columnheader" className="text-right">
          Amount
        </span>
        <span role="columnheader">Date</span>
        <span role="columnheader">Status</span>
        <span role="columnheader" className="text-right">
          Actions
        </span>
      </div>
      <div role="rowgroup">
        {rows.map((o) => {
          const overdue = o.status === "pending" && o.due_on !== null && o.due_on < today;
          const shown = overdue ? "overdue" : o.status;
          return (
            <div key={o.id} role="row" className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 rounded-lg border-b px-3 py-2.5 last:border-b-0 hover:bg-canvas ${COLS}`}>
              <span role="cell" className="min-w-0 max-md:col-start-1 max-md:row-start-1">
                <b className="block truncate">{o.customer_name || "Walk-in customer"}</b>
                <span className="block text-[12.5px] text-muted-foreground">#{o.id.slice(0, 6).toUpperCase()}</span>
              </span>
              <span role="cell" className="min-w-0 max-md:col-start-1 max-md:row-start-2">
                {o.product?.name}
                <span className="block text-[12.5px] text-muted-foreground">
                  {qty(o.quantity)} × {o.product?.unit}
                </span>
              </span>
              <span role="cell" className="text-right font-semibold tabular max-md:col-start-2 max-md:row-start-1">
                {naira(o.amount_kobo)}
              </span>
              <span role="cell" className="text-[13px] text-muted-foreground max-md:col-start-1 max-md:row-start-3">
                {daysAgo(o.sold_on, today)}
                {overdue && o.due_on ? (
                  <span className="block text-bad">Due {new Date(`${o.due_on}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })}</span>
                ) : null}
              </span>
              <span role="cell" className="justify-self-end max-md:col-start-2 max-md:row-start-2 md:justify-self-start">
                <Pill tone={TONE[shown]}>{LABEL[shown]}</Pill>
              </span>
              <span role="cell" className="flex flex-wrap justify-end gap-1 max-md:col-span-2 max-md:row-start-4 max-md:justify-start">
                {o.status === "pending" ? <ActionButton action={setSaleStatusAction.bind(null, o.id, "paid")}>Mark paid</ActionButton> : null}
                {o.status === "paid" ? <ActionButton action={setSaleStatusAction.bind(null, o.id, "delivered")}>Mark delivered</ActionButton> : null}
                <ActionButton action={voidSaleAction.bind(null, o.id)} variant="ghost" confirm="Undo this sale? It was recorded by mistake and should not count.">
                  Undo
                </ActionButton>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
