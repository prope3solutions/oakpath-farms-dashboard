import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Disclosure } from "@/components/ui/disclosure";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/manage/action-button";
import { Card, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { compact, naira } from "@/lib/money";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { setActiveAction, undoLabourAction, undoPaymentAction } from "./actions";
import { PayButton, PayLabourButton, PersonForm } from "./forms";

export const metadata: Metadata = { title: "Salaries" };

const STATUS: Record<string, { text: string; tone: PillTone }> = {
  paid: { text: "Paid", tone: "good" },
  part: { text: "Part paid", tone: "warn" },
  overdue: { text: "Late", tone: "bad" },
  due: { text: "Due soon", tone: "warn" },
  upcoming: { text: "Not due yet", tone: "mute" },
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const koboToInput = (k: number) => (k % 100 === 0 ? String(k / 100) : (k / 100).toFixed(2));
const shiftMonth = (ym: string, by: number) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
const monthName = (ym: string) => new Date(`${ym}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
const fmtDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Owners and managers: who is paid what, tick Paid each month, see the year. */
export default async function SalariesPage({ searchParams }: PageProps<"/salaries">) {
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const sp = await searchParams;
  const today = todayIn(farm.timezone);
  const thisMonth = today.slice(0, 7);
  const month = typeof sp.month === "string" && /^\d{4}-\d{2}$/.test(sp.month) ? sp.month : thisMonth;
  const year = month.slice(0, 4);

  const supabase = await createClient();
  const monthEnd = new Date(Date.UTC(Number(year), Number(month.slice(5)), 0)).toISOString().slice(0, 10);
  const [{ data: rows, error }, { data: people }, { data: yearPay }, { data: members }, { data: labour }, { data: monthPay }] = await Promise.all([
    supabase.rpc("payroll_month", { p_farm: farm.id, p_month: `${month}-01` }),
    supabase.from("payroll_people").select("id, name, job_title, pay_type, monthly_kobo, usual_kobo, pay_day, started_on, active, user_id").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase
      .from("salary_payments")
      .select("person_id, period, amount_kobo")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .gte("period", `${year}-01-01`)
      .lte("period", `${year}-12-01`),
    supabase.from("memberships").select("user_id, person:profiles!memberships_user_id_fkey(full_name, email)").eq("farm_id", farm.id).is("deleted_at", null),
    supabase
      .from("labour_payments")
      .select("id, person_id, amount_kobo, paid_on, for_what, method")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .gte("paid_on", `${month}-01`)
      .lte("paid_on", monthEnd)
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("salary_payments")
      .select("id, person_id, amount_kobo, paid_on, method, note")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .eq("period", `${month}-01`)
      .order("paid_on", { ascending: false })
      .order("created_at", { ascending: false }),
  ]);
  if (error) throw new Error(error.message);
  const list = rows ?? [];
  const due = list.reduce((t, r) => t + Number(r.balance_kobo), 0);
  const paid = list.reduce((t, r) => t + Number(r.paid_kobo ?? 0), 0);
  const late = list.filter((r) => r.status === "overdue").length;
  const memberOptions = (members ?? []).map((m) => ({ value: m.user_id, label: m.person?.full_name || m.person?.email || "Member" }));
  const paidIn = new Map<string, number>();
  for (const p of yearPay ?? []) {
    const k = `${p.person_id}:${p.period.slice(5, 7)}`;
    paidIn.set(k, (paidIn.get(k) ?? 0) + Number(p.amount_kobo));
  }
  const payIn = new Map<string, NonNullable<typeof monthPay>>();
  for (const p of monthPay ?? []) payIn.set(p.person_id, [...(payIn.get(p.person_id) ?? []), p]);
  const yearTotal = (yearPay ?? []).reduce((t, p) => t + Number(p.amount_kobo), 0);
  const monthly = (people ?? []).filter((p) => p.pay_type === "monthly");
  const casual = (people ?? []).filter((p) => p.pay_type === "as_you_go");
  const labourRows = labour ?? [];
  const labourTotal = labourRows.reduce((t, l) => t + Number(l.amount_kobo), 0);
  const labourBy = new Map<string, { n: number; total: number }>();
  for (const l of labourRows) {
    const cur = labourBy.get(l.person_id) ?? { n: 0, total: 0 };
    labourBy.set(l.person_id, { n: cur.n + 1, total: cur.total + Number(l.amount_kobo) });
  }
  const personName = new Map((people ?? []).map((p) => [p.id, p.name]));

  return (
    <Screen>
      <PageHeader title="Salaries" subtitle="Monthly salaries and pay-as-you-go labour. Everything you pay also goes into Expenses." />

      <nav aria-label="Month" className="mb-4 flex items-center gap-2">
        <Link href={`/salaries?month=${shiftMonth(month, -1)}`} className="grid size-11 place-items-center rounded-xl border bg-white hover:bg-canvas" aria-label="Previous month">
          <ChevronLeft className="size-5" />
        </Link>
        <p className="min-w-[150px] text-center font-heading text-2xl text-forest">{monthName(month)}</p>
        <Link href={`/salaries?month=${shiftMonth(month, 1)}`} className="grid size-11 place-items-center rounded-xl border bg-white hover:bg-canvas" aria-label="Next month">
          <ChevronRight className="size-5" />
        </Link>
        {month !== thisMonth ? (
          <Link href="/salaries" className="ml-1 rounded-lg px-3 py-2 text-sm font-semibold text-forest underline underline-offset-4">
            This month
          </Link>
        ) : null}
      </nav>

      <StatRow>
        <Stat label="Still to pay" value={compact(due)} color="#FFC954" note={`${list.filter((r) => Number(r.balance_kobo) > 0).length} people`} />
        <Stat label="Paid this month" value={compact(paid)} color="#4CB04A" note={`${list.filter((r) => Number(r.paid_kobo) > 0).length} people`} />
        <Stat label="Late" value={late} color="#D4503A" note={late ? "Past their pay day" : "Nobody waiting"} />
        {casual.length ? <Stat label="Pay as you go" value={compact(labourTotal)} color="#B0CB38" note={`${labourRows.length} payment${labourRows.length === 1 ? "" : "s"} this month`} /> : null}
        <Stat label={`Paid in ${year}`} value={compact(yearTotal)} color="#0D3B1E" />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-12" title={monthName(month)} aside={`${list.length} on monthly pay`}>
          {list.length ? (
            <ul>
              {list.map((r) => {
                const full = r.status === "paid";
                const partly = !full && (Number(r.paid_kobo) > 0 || Number(r.credit_kobo) > 0);
                const tag = partly ? STATUS.part : STATUS[r.status];
                const mine = payIn.get(r.person_id) ?? [];
                return (
                  <li key={r.person_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_150px_120px_auto]">
                    <span className="min-w-0">
                      <b>{r.name}</b>
                      {r.job_title ? <span className="text-muted-foreground"> · {r.job_title}</span> : null}
                      <small className="block text-muted-foreground">
                        {Number(r.paid_kobo) > 0 ? `Paid ${naira(Number(r.paid_kobo))} of ${naira(Number(r.monthly_kobo))}` : `Salary ${naira(Number(r.monthly_kobo))} · pay day ${fmtDay(r.due_on)}`}
                      </small>
                      {Number(r.credit_kobo) > 0 ? <small className="block text-muted-foreground">{naira(Number(r.credit_kobo))} was paid ahead last month and is counted here.</small> : null}
                      {Number(r.over_kobo) > 0 ? <small className="block font-semibold text-forest">Paid {naira(Number(r.over_kobo))} extra. It comes off next month.</small> : null}
                    </span>
                    <span className="text-right sm:order-none">
                      <b className="block text-lg tabular">{naira(full ? Number(r.paid_kobo) : Number(r.balance_kobo))}</b>
                      <small className="text-muted-foreground">{full ? "paid" : "still owing"}</small>
                    </span>
                    <span className="sm:justify-self-center">
                      <Pill tone={tag.tone}>{tag.text}</Pill>
                    </span>
                    <span className="justify-self-end">
                      <PayButton personId={r.person_id} name={r.name.split(" ")[0]} month={month} balance={full ? "" : koboToInput(Number(r.balance_kobo))} label={full ? "Pay more" : partly ? "Pay the rest" : "Pay"} today={today} />
                    </span>
                    {mine.length ? (
                      <ul className="col-span-full rounded-xl bg-canvas px-3 py-1">
                        {mine.map((pay) => (
                          <li key={pay.id} className="flex items-center gap-3 border-b py-1.5 text-sm last:border-b-0">
                            <span className="min-w-0 flex-1 text-muted-foreground">
                              {fmtDay(pay.paid_on)} · {pay.method === "cash" ? "Cash" : pay.method === "transfer" ? "Transfer" : "Other"}
                              {pay.note ? ` · ${pay.note}` : ""}
                            </span>
                            <b className="tabular">{naira(Number(pay.amount_kobo))}</b>
                            <ActionButton action={undoPaymentAction.bind(null, pay.id)} confirm={`Undo this ${naira(Number(pay.amount_kobo))} payment to ${r.name}? It is removed from Expenses too.`} variant="ghost">
                              Undo
                            </ActionButton>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty>{monthly.length ? "Nobody was on monthly pay this month." : casual.length ? "Nobody is on a monthly salary. Your pay-as-you-go workers are below." : "No one on the payroll yet. Add the first person below."}</Empty>
          )}
        </Card>

        {casual.length ? (
          <Card className="lg:col-span-12" title="Pay as you go" aside={`${monthName(month)}: ${naira(labourTotal)}`}>
            <ul>
              {casual.filter((p) => p.active).map((p) => {
                const got = labourBy.get(p.id);
                return (
                  <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b py-3 last:border-b-0">
                    <span className="min-w-0">
                      <b>{p.name}</b>
                      {p.job_title ? <span className="text-muted-foreground"> · {p.job_title}</span> : null}
                      <small className="block text-muted-foreground">{got ? `${got.n} payment${got.n === 1 ? "" : "s"} this month · ${naira(got.total)}` : "Not paid this month"}</small>
                    </span>
                    <span className="contents">
                      <PayLabourButton personId={p.id} name={p.name.split(" ")[0]} usual={p.usual_kobo ? koboToInput(Number(p.usual_kobo)) : ""} today={today} />
                    </span>
                  </li>
                );
              })}
            </ul>
            {labourRows.length ? (
              <div className="mt-4 border-t pt-3">
                <p className="mb-1 text-sm font-semibold text-muted-foreground">Paid in {monthName(month)}</p>
                <ul>
                  {labourRows.map((l) => (
                    <li key={l.id} className="flex items-center gap-3 border-b py-2.5 last:border-b-0">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{personName.get(l.person_id) ?? "Worker"}{l.for_what ? `, ${l.for_what}` : ""}</span>
                        <span className="block text-[13px] text-muted-foreground">{fmtDay(l.paid_on)} · {l.method === "transfer" ? "Transfer" : l.method === "cash" ? "Cash" : "Other"}</span>
                      </span>
                      <b className="shrink-0 tabular">{naira(Number(l.amount_kobo))}</b>
                      <ActionButton action={undoLabourAction.bind(null, l.id)} confirm="Undo this payment? It is removed from Expenses too." variant="ghost">
                        Undo
                      </ActionButton>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Card>
        ) : null}

        {monthly.length ? (
          <Card className="min-w-0 lg:col-span-12" title={`${year} at a glance`} aside="Tick = paid in full · ½ = part paid">
            <div className="relative -mx-1 overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead>
                  <tr className="text-xs text-muted-foreground">
                    <th className="px-1 py-2 text-left font-semibold">Person</th>
                    {MONTHS.map((m, i) => (
                      <th key={m} className={`px-1 py-2 font-semibold ${`${year}-${String(i + 1).padStart(2, "0")}` === month ? "text-forest" : ""}`}>
                        {m}
                      </th>
                    ))}
                    <th className="px-1 py-2 text-right font-semibold">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {monthly.map((p) => {
                    let total = 0;
                    return (
                      <tr key={p.id} className="border-t">
                        <td className="px-1 py-2 font-semibold">{p.name}</td>
                        {MONTHS.map((m, i) => {
                          const mm = String(i + 1).padStart(2, "0");
                          const amt = paidIn.get(`${p.id}:${mm}`);
                          if (amt) total += amt;
                          const ym = `${year}-${mm}`;
                          const owed = !amt && ym < thisMonth && p.started_on.slice(0, 7) <= ym && p.active;
                          const partial = Boolean(amt) && Number(amt) < Number(p.monthly_kobo);
                          return (
                            <td key={m} className="px-1 py-2 text-center">
                              {amt && partial ? (
                                <span className="inline-grid size-6 place-items-center rounded-full bg-warn-bg text-xs font-bold text-warn-ink" title={`Part paid: ${naira(amt)}`}>
                                  ½<span className="sr-only">{`Part paid ${naira(amt)}`}</span>
                                </span>
                              ) : amt ? (
                                <span className="inline-grid size-6 place-items-center rounded-full bg-good-bg text-good" title={naira(amt)}>
                                  <Check className="size-4" strokeWidth={3} />
                                  <span className="sr-only">{`Paid ${naira(amt)}`}</span>
                                </span>
                              ) : owed ? (
                                <span className="inline-grid size-6 place-items-center rounded-full bg-bad-bg text-xs font-bold text-bad" title="Not paid">
                                  !<span className="sr-only">Not paid</span>
                                </span>
                              ) : (
                                <span className="text-muted-foreground">·</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="px-1 py-2 text-right font-semibold tabular">{total ? compact(total) : "–"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        ) : null}

        <Card className="lg:col-span-12" title="Everyone you pay">
          {(people ?? []).length ? (
            <ul className="grid gap-2">
              {(people ?? []).map((p) => (
                <li key={p.id}>
                  <Disclosure className="rounded-xl border bg-white px-4 py-3" bodyClassName="mt-4 grid gap-4" summary={<><span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-2"><span>
                        <b>{p.name}</b>
                        <span className="text-muted-foreground">
                          {" "}
                          {p.pay_type === "as_you_go" ? " · Pay as you go" : ` · ${naira(Number(p.monthly_kobo))} a month · pay day ${p.pay_day}`}
                        </span>
                      </span>
                      {p.active ? <Pill tone="good">Active</Pill> : <Pill tone="mute">Stopped</Pill>}</span></>}>
                      <PersonForm
                        person={{
                          id: p.id,
                          name: p.name,
                          jobTitle: p.job_title ?? "",
                          payType: p.pay_type as "monthly" | "as_you_go",
                          monthly: p.pay_type === "monthly" ? koboToInput(Number(p.monthly_kobo)) : "",
                          usual: p.usual_kobo ? koboToInput(Number(p.usual_kobo)) : "",
                          payDay: String(p.pay_day),
                          startedOn: p.started_on,
                          userId: p.user_id ?? "",
                        }}
                        members={memberOptions}
                        today={today}
                      />
                      <div className="border-t pt-3">
                        {p.active ? (
                          <ActionButton action={setActiveAction.bind(null, p.id, false)} confirm={`Stop paying ${p.name}? Past payments stay on record.`} variant="destructive">
                            Stop paying (left the farm)
                          </ActionButton>
                        ) : (
                          <ActionButton action={setActiveAction.bind(null, p.id, true)} variant="outline">
                            Start paying again
                          </ActionButton>
                        )}
                      </div>
                    </Disclosure>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nobody yet.</Empty>
          )}
          <Disclosure className="mt-4 rounded-xl border bg-canvas px-4 py-3" defaultOpen={(people ?? []).length === 0} summaryClassName="font-semibold text-forest" bodyClassName="mt-3" summary={<><Plus className="size-5" /> Add a person</>}>
              <PersonForm members={memberOptions} today={today} />
            </Disclosure>
        </Card>
      </div>
    </Screen>
  );
}
