import { Pill as PillIcon, Plus, Syringe } from "lucide-react";
import Link from "next/link";
import { ActionButton } from "@/components/manage/action-button";
import { Card, Empty, Pill, type PillTone, Screen, Stat, StatRow } from "@/components/manage/ui";
import { MenuTrigger } from "@/components/mobile-menu";
import { PhotoThumb } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { loadPhotos } from "@/lib/photos";
import { requireFarm } from "@/lib/farm";
import { POULTRY_VET_CHART } from "@/lib/health-templates";
import { createClient } from "@/lib/supabase/server";
import { removeProgramAction, removeStepAction, applyTemplateAction, voidDoseAction } from "./actions";
import { AssignForm, NewProgramForm, StepForm, StepItemSelect } from "./forms";

const STATUS: Record<string, { text: string; tone: PillTone }> = {
  overdue: { text: "Overdue", tone: "bad" },
  due: { text: "Due now", tone: "warn" },
  soon: { text: "This week", tone: "mute" },
  done: { text: "Given", tone: "good" },
  later: { text: "Later", tone: "mute" },
};

/**
 * The Vaccines page and the Medicine page are the same screen for two kinds of
 * treatment. Medicine also lists "care" steps (a feed change, debeaking) and
 * one-off treatments that are not on any schedule.
 */
export async function HealthKindPage({ kind }: { kind: "vaccine" | "medicine" }) {
  const isVaccine = kind === "vaccine";
  const mine = (k: string) => (isVaccine ? k === "vaccine" : k !== "vaccine");
  const { farm } = await requireFarm({ roles: ["owner", "manager"] });
  const supabase = await createClient();
  const [{ data: programs }, { data: steps }, { data: groups }, { data: schedule }, { data: items }] = await Promise.all([
    supabase.from("health_programs").select("id, name, notes").eq("farm_id", farm.id).is("deleted_at", null).order("created_at"),
    supabase
      .from("health_program_steps")
      .select("id, program_id, day_from, day_to, title, route, remark, item_id, kind")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .order("day_from")
      .order("title"),
    supabase.from("livestock_groups").select("id, name, kind, head_count, program_id, started_on").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase.rpc("health_schedule", { p_farm: farm.id }),
    supabase.from("inventory_items").select("id, name, unit").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
  ]);
  const { data: treatments } = isVaccine
    ? { data: [] }
    : await supabase
        .from("health_doses")
        .select("id, given_on, title, reason, quantity, group:livestock_groups(name), person:profiles!health_doses_created_by_fkey(full_name), item:inventory_items(name, unit)")
        .eq("farm_id", farm.id)
        .is("deleted_at", null)
        .is("step_id", null)
        .order("given_on", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(12);
  const rows = (schedule ?? []).filter((r) => mine(r.kind));
  const itemOptions = (items ?? []).map((i) => ({ value: i.id, label: `${i.name} (${i.unit})` }));
  const programOptions = (programs ?? []).map((p) => ({ value: p.id, label: p.name }));
  const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const when = (r: (typeof rows)[number]) => (r.due_from === r.due_to ? fmt(r.due_from) : `${fmt(r.due_from)} to ${fmt(r.due_to)}`);

  const overdue = rows.filter((r) => r.status === "overdue");
  const now = rows.filter((r) => r.status === "due");
  const soon = rows.filter((r) => r.status === "soon");
  const given = rows.filter((r) => r.status === "done").sort((a, b) => (b.given_on ?? "").localeCompare(a.given_on ?? ""));
  const dosePhotos = await loadPhotos(farm.id, "health_dose", given.slice(0, 12).map((r) => r.dose_id ?? ""));

  return (
    <Screen>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <MenuTrigger />
            <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">{isVaccine ? "Vaccines" : "Medicine"}</h1>
          </div>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            {isVaccine
              ? "Your vaccine schedules, which batch follows which, and what is due. Staff mark doses as given on their phones."
              : "Medicine and care for your animals: what is due on the schedule, and one-off treatments for a sick pen. Staff record them on their phones."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isVaccine ? (
            <Button asChild size="lg" variant="outline">
              <Link href="/home/health">
                <Syringe /> Record a dose
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild size="lg">
                <Link href="/home/medicine">
                  <PillIcon /> Record medicine given
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/home/health">Scheduled doses</Link>
              </Button>
            </>
          )}
        </div>
      </div>

      <StatRow>
        <Stat label="Overdue" value={overdue.length} color="#D4503A" note={overdue.length ? "Give these as soon as you can" : "Nothing late"} />
        <Stat label="Due now" value={now.length} color="#FFC954" />
        <Stat label="Next 7 days" value={soon.length} color="#4CB04A" />
        <Stat label="Given" value={given.length} color="#0D3B1E" note="All time" />
      </StatRow>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <Card className="lg:col-span-7" title="What needs doing" aside="Overdue, due now and this week">
          {overdue.length + now.length + soon.length ? (
            <ul>
              {[...overdue, ...now, ...soon].map((r) => (
                <li key={`${r.group_id}-${r.step_id}`} className="flex items-start justify-between gap-3 border-b py-2.5 last:border-b-0">
                  <span className="min-w-0">
                    <b>{r.title}</b>
                    {r.route ? <span className="text-muted-foreground"> · {r.route}</span> : null}
                    <small className="block text-muted-foreground">
                      {r.group_name} · {when(r)}
                      {r.remark ? ` · ${r.remark}` : ""}
                    </small>
                  </span>
                  <Pill tone={STATUS[r.status].tone}>{STATUS[r.status].text}</Pill>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{rows.length ? "Nothing due this week." : isVaccine ? "Give a batch a program and a hatch or arrival date below, and its doses show here." : "Nothing scheduled. Medicine steps in your program show here, or record a one-off treatment above."}</Empty>
          )}
        </Card>

        <Card className="lg:col-span-5" title={isVaccine ? "Recently given" : "Recently given (scheduled)"}>
          {given.length ? (
            <ul>
              {given.slice(0, 12).map((r) => (
                <li key={r.dose_id} className="flex items-start justify-between gap-3 border-b py-2.5 last:border-b-0">
                  <span className="min-w-0">
                    {r.title}
                    <small className="block text-muted-foreground">
                      {r.group_name} · {r.given_on ? fmt(r.given_on) : ""} · {r.given_by ?? "Staff"}
                    </small>
                  </span>
                  {r.dose_id && dosePhotos.get(r.dose_id) ? <PhotoThumb url={dosePhotos.get(r.dose_id) as string} /> : null}
                  {r.dose_id ? (
                    <ActionButton action={voidDoseAction.bind(null, r.dose_id)} confirm="Undo this dose? Any vaccine taken from stock goes back." variant="ghost">
                      Undo
                    </ActionButton>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Nothing given yet.</Empty>
          )}
        </Card>

        {isVaccine ? (
        <Card className="lg:col-span-12" title="Batches" aside="Which program each group follows, counted from its hatch or arrival date">
          {groups && groups.length ? (
            programOptions.length ? (
              <ul className="grid gap-4">
                {groups.map((g) => {
                  const mine = rows.filter((r) => r.group_id === g.id);
                  const done = mine.filter((r) => r.status === "done").length;
                  const late = mine.filter((r) => r.status === "overdue").length;
                  return (
                    <li key={g.id} className="grid gap-2 border-b pb-4 last:border-b-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <b>
                          {g.name} <span className="font-normal text-muted-foreground">· {g.kind}</span>
                        </b>
                        {mine.length ? (
                          <span className="flex gap-2">
                            <Pill tone="good">
                              {done} of {mine.length} given
                            </Pill>
                            {late ? <Pill tone="bad">{late} overdue</Pill> : null}
                          </span>
                        ) : null}
                      </div>
                      <AssignForm groupId={g.id} programs={programOptions} programId={g.program_id ?? ""} startedOn={g.started_on ?? ""} />
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>Add a program first (below), then choose it here for each batch.</Empty>
            )
          ) : (
            <Empty>No livestock groups yet. Add them on the Livestock page.</Empty>
          )}
        </Card>
        ) : null}

        {!isVaccine ? (
          <Card className="lg:col-span-12" title="Other treatments" aside="One-off medicine that is not on a schedule">
            {(treatments ?? []).length ? (
              <ul>
                {(treatments ?? []).map((t) => (
                  <li key={t.id} className="flex items-start justify-between gap-3 border-b py-2.5 last:border-b-0">
                    <span className="min-w-0">
                      <b>{t.title}</b>
                      {t.reason ? <span className="text-muted-foreground"> · {t.reason}</span> : null}
                      <small className="block text-muted-foreground">
                        {t.group?.name} · {fmt(t.given_on)} · {t.person?.full_name ?? "Staff"}
                        {t.quantity ? ` · ${Number(t.quantity)} ${t.item?.unit ?? ""} ${t.item?.name ?? ""}` : ""}
                      </small>
                    </span>
                    <ActionButton action={voidDoseAction.bind(null, t.id)} confirm="Undo this treatment? Any medicine taken from stock goes back." variant="ghost">
                      Undo
                    </ActionButton>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No one-off treatments yet. Tap Record medicine given when you treat a sick pen.</Empty>
            )}
          </Card>
        ) : null}

      </div>

      <h2 className="mt-8 mb-3 text-[26px] text-forest">{isVaccine ? "Vaccine schedules" : "Medicine schedules"}</h2>
      {(programs ?? []).length === 0 && !isVaccine ? (
        <div className="mb-[18px] rounded-2xl border-2 border-dashed bg-white p-6">
          <p className="font-semibold text-forest">No schedule yet</p>
          <p className="mt-1 max-w-2xl text-muted-foreground">Medicine and care steps come from the same program as your vaccines. Set one up on the Vaccines page, then its medicine steps show here.</p>
          <Button asChild size="touch" className="mt-4">
            <Link href="/vaccines">Go to Vaccines</Link>
          </Button>
        </div>
      ) : null}

      {(programs ?? []).length === 0 && isVaccine ? (
        <div className="mb-[18px] rounded-2xl border-2 border-dashed border-leaf/50 bg-white p-6">
          <p className="font-semibold text-forest">Start from your vet&apos;s chart</p>
          <p className="mt-1 max-w-2xl text-muted-foreground">
            Loads the poultry immunization chart you shared ({POULTRY_VET_CHART.steps.length} steps, from Marek&apos;s on day 1 to layers mash at 10% production). You can change any step after.
            Please check it with your vet.
          </p>
          <div className="mt-4">
            <ActionButton action={applyTemplateAction.bind(null, POULTRY_VET_CHART.key)} variant="default" size="touch">
              Use the vet chart
            </ActionButton>
          </div>
        </div>
      ) : null}

      <div className="grid gap-[18px]">
        {(programs ?? []).map((p) => {
          const mineSteps = (steps ?? []).filter((s) => s.program_id === p.id && mine(s.kind));
          return (
            <Card key={p.id} title={p.name} aside={`${mineSteps.length} step${mineSteps.length === 1 ? "" : "s"}`}>
              {p.notes ? <p className="mb-3 rounded-lg bg-warn-bg px-3 py-2 text-sm text-warn-ink">{p.notes}</p> : null}
              {mineSteps.length ? (
                <div className="-mx-1 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead className="text-xs tracking-wide text-muted-foreground uppercase">
                      <tr>
                        <th className="px-1 py-2 font-semibold">Day</th>
                        <th className="px-1 py-2 font-semibold">What is given</th>
                        <th className="px-1 py-2 font-semibold">Route</th>
                        <th className="px-1 py-2 font-semibold">Uses from stock</th>
                        <th className="px-1 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {mineSteps.map((s) => (
                        <tr key={s.id} className="border-t align-top">
                          <td className="px-1 py-2.5 font-semibold whitespace-nowrap tabular">{s.day_to && s.day_to !== s.day_from ? `${s.day_from}–${s.day_to}` : s.day_from}</td>
                          <td className="px-1 py-2.5">
                            {s.title}
                            {s.remark ? <small className="block text-muted-foreground">{s.remark}</small> : null}
                          </td>
                          <td className="px-1 py-2.5 whitespace-nowrap">{s.route}</td>
                          <td className="px-1 py-2">
                            <StepItemSelect stepId={s.id} value={s.item_id ?? ""} items={itemOptions} />
                          </td>
                          <td className="px-1 py-2 text-right">
                            <ActionButton action={removeStepAction.bind(null, s.id)} confirm={`Remove "${s.title}" from ${p.name}?`} variant="ghost">
                              Remove
                            </ActionButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty>{isVaccine ? "No vaccines in this program yet. Add the first one below." : "No medicine steps in this program yet. Add the first one below."}</Empty>
              )}
              <details className="mt-4 rounded-xl border bg-canvas px-4 py-3">
                <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
                  <Plus className="size-5" /> {isVaccine ? "Add a vaccine" : "Add a medicine or care step"}
                </summary>
                <div className="mt-3">
                  <StepForm programId={p.id} items={itemOptions} kind={kind} />
                </div>
              </details>
              <div className={`mt-4 border-t pt-3 ${isVaccine ? "" : "hidden"}`}>
                <ActionButton action={removeProgramAction.bind(null, p.id)} confirm={`Remove the program "${p.name}"? Doses already given stay on record.`} variant="destructive">
                  Remove program
                </ActionButton>
              </div>
            </Card>
          );
        })}
      </div>

      <details className={`mt-[18px] rounded-2xl border bg-card px-5 py-4 ${isVaccine ? "" : "hidden"}`}>
        <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 font-semibold text-forest [&::-webkit-details-marker]:hidden">
          <Plus className="size-5" /> Add another program
        </summary>
        <div className="mt-4 grid max-w-2xl gap-4">
          <NewProgramForm />
          {(programs ?? []).length ? (
            <div>
              <ActionButton action={applyTemplateAction.bind(null, POULTRY_VET_CHART.key)} variant="outline">
                Add another copy of the vet chart
              </ActionButton>
            </div>
          ) : null}
        </div>
      </details>
    </Screen>
  );
}
