import { Phone, Plus } from "lucide-react";
import type { Metadata } from "next";
import { ActionButton } from "@/components/manage/action-button";
import { Card, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { compact, naira } from "@/lib/money";
import { shortDate, todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { setLeaseActiveAction, undoLeasePaymentAction } from "./actions";
import { LeaseForm, PayRentButton } from "./forms";

export const metadata: Metadata = { title: "Rent and lease" };

const STATUS: Record<string, { text: string; tone: PillTone }> = {
  overdue: { text: "Late", tone: "bad" },
  due: { text: "Due soon", tone: "warn" },
  upcoming: { text: "Not due yet", tone: "mute" },
  paid_up: { text: "Paid up", tone: "good" },
  ended: { text: "Ended", tone: "mute" },
};
const EVERY = { monthly: "a month", quarterly: "every 3 months", yearly: "a year" } as const;
const PER_YEAR = { monthly: 12, quarterly: 4, yearly: 1 } as const;

const koboToInput = (k: number) => (k % 100 === 0 ? String(k / 100) : (k / 100).toFixed(2));
const fullDate = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);

/** Owners and managers: land or buildings the farm rents. Skip it if you own your farm. */
export default async function RentPage() {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const today = todayIn(farm.timezone);
  const supabase = await createClient();
  const [{ data: status, error }, { data: all }, { data: paid }] = await Promise.all([
    supabase.rpc("lease_status", { p_farm: farm.id }),
    supabase.from("leases").select("id, name, landlord, landlord_phone, amount_kobo, frequency, starts_on, ends_on, note, active").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase.from("lease_payments").select("id, lease_id, period_start, amount_kobo, paid_on, method").eq("farm_id", farm.id).is("deleted_at", null).order("paid_on", { ascending: false }).limit(60),
  ]);
  if (error) throw new Error(error.message);
  const cards = status ?? [];
  const leases = all ?? [];
  const byId = new Map(leases.map((l) => [l.id, l]));
  const stopped = leases.filter((l) => !l.active);
  const perYear = cards.reduce((t, c) => t + Number(c.amount_kobo) * PER_YEAR[c.frequency as keyof typeof PER_YEAR], 0);
  const paidYear = cards.reduce((t, c) => t + Number(c.paid_kobo_year), 0);
  const next = cards.find((c) => c.next_due);
  const late = cards.filter((c) => c.status === "overdue").length;
  const history = paid ?? [];
  const asForm = (l: (typeof leases)[number]) => ({
    id: l.id,
    name: l.name,
    landlord: l.landlord ?? "",
    landlordPhone: l.landlord_phone ?? "",
    amount: koboToInput(Number(l.amount_kobo)),
    frequency: l.frequency as "monthly" | "quarterly" | "yearly",
    startsOn: l.starts_on,
    endsOn: l.ends_on ?? "",
    note: l.note ?? "",
  });

  return (
    <Screen>
      <PageHeader title="Rent and lease" subtitle="For land or buildings you rent. If you own your farm, you can skip this page." />

      {cards.length ? (
        <StatRow>
          <Stat label="Next rent" value={next?.next_due ? (next.next_due.slice(0, 4) === today.slice(0, 4) ? shortDate(next.next_due) : fullDate(next.next_due)) : "None"} note={next ? `${naira(Number(next.amount_kobo))} · ${next.name}` : "Nothing left to pay"} />
          <Stat label="Late" value={late} note={late ? "Rent past its date" : "Nothing late"} />
          <Stat label="Rent per year" value={compact(perYear)} note={`${cards.length} lease${cards.length === 1 ? "" : "s"}`} />
          <Stat label={`Paid in ${today.slice(0, 4)}`} value={compact(paidYear)} />
        </StatRow>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-12" title="Your leases" aside={`${cards.length} active`}>
          {cards.length ? (
            <ul>
              {cards.map((c) => {
                const l = byId.get(c.lease_id);
                const s = STATUS[c.status];
                const left = c.ends_on ? daysBetween(today, c.ends_on) : null;
                return (
                  <li key={c.lease_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b py-4 last:border-b-0">
                    <span className="min-w-0">
                      <b className="text-[17px]">{c.name}</b>
                      <small className="mt-0.5 block text-muted-foreground">
                        {naira(Number(c.amount_kobo))} {EVERY[c.frequency as keyof typeof EVERY]}
                        {c.landlord ? ` · ${c.landlord}` : ""}
                      </small>
                      <small className="block text-muted-foreground">
                        {c.next_due ? `${c.status === "overdue" ? "Was due" : "Next rent"} ${fullDate(c.next_due)}` : c.status === "ended" ? "Lease ended" : "Nothing left to pay"}
                        {c.ends_on ? ` · Lease ends ${fullDate(c.ends_on)}` : ""}
                      </small>
                      {c.landlord_phone ? (
                        <a href={`tel:${c.landlord_phone.replace(/[^\d+]/g, "")}`} className="mt-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-forest underline underline-offset-4">
                          <Phone className="size-4" /> {c.landlord_phone}
                        </a>
                      ) : null}
                    </span>
                    <span className="flex flex-col items-end gap-1.5">
                      <Pill tone={s.tone}>{s.text}</Pill>
                      {left !== null && left >= 0 && left <= 60 ? <Pill tone="warn">{left === 0 ? "Ends today" : `Ends in ${left} day${left === 1 ? "" : "s"}`}</Pill> : null}
                    </span>
                    {c.next_due && c.status !== "ended" ? (
                      <span className="col-span-full">
                        <PayRentButton leaseId={c.lease_id} period={c.next_due} periodLabel={fullDate(c.next_due)} amount={koboToInput(Number(c.amount_kobo))} today={today} />
                      </span>
                    ) : null}
                    {l ? (
                      <details className="col-span-full rounded-xl border bg-white px-4 py-2.5">
                        <summary className="flex min-h-9 cursor-pointer list-none items-center font-semibold text-forest [&::-webkit-details-marker]:hidden">Change details</summary>
                        <div className="mt-3 grid gap-4">
                          <LeaseForm lease={asForm(l)} today={today} />
                          <div className="border-t pt-3">
                            <ActionButton action={setLeaseActiveAction.bind(null, l.id, false)} confirm={`Stop tracking ${l.name}? Past payments stay on record.`} variant="destructive">
                              Lease has ended: stop tracking
                            </ActionButton>
                          </div>
                        </div>
                      </details>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>No lease yet. Add the land or building you rent below, and we will remind you before rent is due.</Empty>
          )}
          <details className="mt-4 rounded-xl border bg-canvas px-4 py-3" open={cards.length === 0 && stopped.length === 0}>
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
              <Plus className="size-5" /> Add a lease
            </summary>
            <div className="mt-3">
              <LeaseForm today={today} />
            </div>
          </details>
        </Card>

        {history.length ? (
          <Card className="lg:col-span-12" title="Rent paid" aside="Latest first">
            <ul>
              {history.map((p) => (
                <li key={p.id} className="flex items-center gap-3 border-b py-3 last:border-b-0">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{byId.get(p.lease_id)?.name ?? "Lease"}</span>
                    <span className="block text-[13px] text-muted-foreground">
                      For rent from {fullDate(p.period_start)} · paid {shortDate(p.paid_on)} · {p.method === "transfer" ? "Transfer" : p.method === "cash" ? "Cash" : "Other"}
                    </span>
                  </span>
                  <b className="shrink-0 tabular">{naira(Number(p.amount_kobo))}</b>
                  <ActionButton action={undoLeasePaymentAction.bind(null, p.id)} confirm="Undo this payment? It is removed from Expenses too." variant="ghost">
                    Undo
                  </ActionButton>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {stopped.length ? (
          <Card className="lg:col-span-12" title="Ended leases">
            <ul className="grid gap-2">
              {stopped.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-white px-4 py-3">
                  <span>
                    <b>{l.name}</b>
                    <span className="text-muted-foreground"> · {naira(Number(l.amount_kobo))} {EVERY[l.frequency as keyof typeof EVERY]}</span>
                  </span>
                  <ActionButton action={setLeaseActiveAction.bind(null, l.id, true)} variant="outline">
                    Track again
                  </ActionButton>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
      </div>
    </Screen>
  );
}
