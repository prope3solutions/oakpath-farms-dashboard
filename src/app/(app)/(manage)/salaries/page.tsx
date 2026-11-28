import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/manage/action-button";
import { Card, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { PageHeader } from "@/components/page-header";
import { requireFarm } from "@/lib/farm";
import { compact, naira } from "@/lib/money";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { setActiveAction, undoPaymentAction } from "./actions";
import { PayButton, PersonForm } from "./forms";

export const metadata: Metadata = { title: "Salaries" };

const STATUS: Record<string, { text: string; tone: PillTone }> = {
  paid: { text: "Paid", tone: "good" },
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
  const [{ data: rows, error }, { data: people }, { data: yearPay }, { data: members }] = await Promise.all([
    supabase.rpc("payroll_month", { p_farm: farm.id, p_month: `${month}-01` }),
    supabase.from("payroll_people").select("id, name, job_title, monthly_kobo, pay_day, started_on, active, user_id").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase
      .from("salary_payments")
      .select("person_id, period, amount_kobo")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .gte("period", `${year}-01-01`)
      .lte("period", `${year}-12-01`),
    supabase.from("memberships").select("user_id, person:profiles!memberships_user_id_fkey(full_name, email)").eq("farm_id", farm.id).is("deleted_at", null),
  ]);
  if (error) throw new Error(error.message);
  const list = rows ?? [];
  const due = list.reduce((t, r) => t + (r.status === "paid" ? 0 : Number(r.monthly_kobo)), 0);
  const paid = list.reduce((t, r) => t + Number(r.paid_kobo ?? 0), 0);
  const late = list.filter((r) => r.status === "overdue").length;
  const memberOptions = (members ?? []).map((m) => ({ value: m.user_id, label: m.person?.full_name || m.person?.email || "Member" }));
  const paidIn = new Map<string, number>();
  for (const p of yearPay ?? []) paidIn.set(`${p.person_id}:${p.period.slice(5, 7)}`, Number(p.amount_kobo));
  const yearTotal = (yearPay ?? []).reduce((t, p) => t + Number(p.amount_kobo), 0);

  return (
    <Screen>
      <PageHeader title="Salaries" subtitle="Who is paid what. Tick Paid each month; it also goes into Expenses under Salaries." />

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
        <Stat label="Still to pay" value={compact(due)} color="#FFC954" note={`${list.filter((r) => r.status !== "paid").length} people`} />
        <Stat label="Paid this month" value={compact(paid)} color="#4CB04A" note={`${list.filter((r) => r.status === "paid").length} people`} />
        <Stat label="Late" value={late} color="#D4503A" note={late ? "Past their pay day" : "Nobody waiting"} />
        <Stat label={`Paid in ${year}`} value={compact(yearTotal)} color="#0D3B1E" />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-12" title={monthName(month)} aside={`${list.length} on the payroll`}>
          {list.length ? (
            <ul>
              {list.map((r) => (
                <li key={r.person_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_130px_120px_auto]">
                  <span className="min-w-0">
                    <b>{r.name}</b>
                    {r.job_title ? <span className="text-muted-foreground"> · {r.job_title}</span> : null}
                    <small className="block text-muted-foreground">
                      {r.status === "paid" && r.paid_on ? `Paid ${fmtDay(r.paid_on)} by ${r.method === "cash" ? "cash" : r.method === "transfer" ? "transfer" : "other"}` : `Pay day ${fmtDay(r.due_on)}`}
                    </small>
                  </span>
                  <b className="text-right text-lg tabular sm:order-none">{naira(Number(r.status === "paid" ? r.paid_kobo : r.monthly_kobo))}</b>
                  <span className="sm:justify-self-center">
                    <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].text}</Pill>
                  </span>
                  <span className="justify-self-end">
                    {r.status === "paid" && r.payment_id ? (
                      <ActionButton action={undoPaymentAction.bind(null, r.payment_id)} confirm={`Undo ${r.name}'s payment for ${monthName(month)}? The salary expense is removed too.`} variant="ghost">
                        Undo
                      </ActionButton>
                    ) : (
                      <PayButton personId={r.person_id} name={r.name.split(" ")[0]} month={month} amount={koboToInput(Number(r.monthly_kobo))} today={today} />
                    )}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{(people ?? []).length ? "Nobody was on the payroll this month." : "No one on the payroll yet. Add the first person below."}</Empty>
          )}
        </Card>

        {(people ?? []).length ? (
          <Card className="min-w-0 lg:col-span-12" title={`${year} at a glance`} aside="Tick = paid that month">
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
                  {(people ?? []).map((p) => {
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
                          return (
                            <td key={m} className="px-1 py-2 text-center">
                              {amt ? (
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

        <Card className="lg:col-span-12" title="People on the payroll">
          {(people ?? []).length ? (
            <ul className="grid gap-2">
              {(people ?? []).map((p) => (
                <li key={p.id}>
                  <details className="rounded-xl border bg-white px-4 py-3">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
                      <span>
                        <b>{p.name}</b>
                        <span className="text-muted-foreground">
                          {" "}
                          · {naira(Number(p.monthly_kobo))} a month · pay day {p.pay_day}
                        </span>
                      </span>
                      {p.active ? <Pill tone="good">Active</Pill> : <Pill tone="mute">Stopped</Pill>}
                    </summary>
                    <div className="mt-4 grid gap-4">
                      <PersonForm
                        person={{
                          id: p.id,
                          name: p.name,
                          jobTitle: p.job_title ?? "",
                          monthly: koboToInput(Number(p.monthly_kobo)),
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
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nobody yet.</Empty>
          )}
          <details className="mt-4 rounded-xl border bg-canvas px-4 py-3" open={(people ?? []).length === 0}>
            <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
              <Plus className="size-5" /> Add a person
            </summary>
            <div className="mt-3">
              <PersonForm members={memberOptions} today={today} />
            </div>
          </details>
        </Card>
      </div>
    </Screen>
  );
}
