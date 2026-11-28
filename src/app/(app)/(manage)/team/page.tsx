import type { Metadata } from "next";
import { ActionButton } from "@/components/manage/action-button";
import { Card, Empty, Pill, Screen } from "@/components/manage/ui";
import { Activity } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { requireFarm } from "@/lib/farm";
import { todayIn } from "@/lib/periods";
import { createClient } from "@/lib/supabase/server";
import { cancelInviteAction, deleteTaskAction, removeMemberAction, setTaskDoneAction } from "./actions";
import { InviteForm } from "./invite-form";
import { RoleSelect } from "./role-select";
import { TaskForm } from "./task-form";

export const metadata: Metadata = { title: "Team and tasks" };

const ROLE = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;
const PRIORITY = { high: "bad", medium: "warn", low: "mute" } as const;

export default async function TeamPage() {
  const { farm, role, user } = await requireFarm({ roles: ["owner", "manager"] });
  const isOwner = role === "owner";
  const supabase = await createClient();
  const today = todayIn(farm.timezone);
  const yesterday = new Date(Date.parse(`${today}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: farm.timezone }).format(new Date(iso));

  const [{ data: members }, { data: invites }, { data: tasks }, { data: fields }, { data: groups }] = await Promise.all([
    supabase
      .from("memberships")
      .select("id, user_id, role, job_title, person:profiles!memberships_user_id_fkey(full_name, email)")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .order("created_at"),
    isOwner
      ? supabase
          .from("invites")
          .select("id, email, role, expires_at")
          .eq("farm_id", farm.id)
          .is("accepted_at", null)
          .is("deleted_at", null)
          .gt("expires_at", new Date().toISOString())
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] as { id: string; email: string; role: "owner" | "manager" | "worker"; expires_at: string }[] }),
    // Open tasks, plus anything finished in the last day so today's progress shows.
    supabase
      .from("tasks")
      .select("id, title, assigned_to, due_at, done_at, priority, field:fields(name), herd:livestock_groups(name)")
      .eq("farm_id", farm.id)
      .is("deleted_at", null)
      .or(`done_at.is.null,done_at.gte.${yesterday}T00:00:00Z`)
      .order("due_at", { ascending: true, nullsFirst: false })
      .limit(80),
    supabase.from("fields").select("id, name, crop").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
    supabase.from("livestock_groups").select("id, name").eq("farm_id", farm.id).is("deleted_at", null).order("name"),
  ]);

  const people = (members ?? []).map((m) => ({ ...m, name: m.person?.full_name || m.person?.email || "Staff" }));
  const nameOf = new Map(people.map((p) => [p.user_id, p.name]));
  const all = tasks ?? [];
  const doneToday = all.filter((t) => t.done_at && dayOf(t.done_at) === today);
  const open = all.filter((t) => !t.done_at);
  const dueToday = all.filter((t) => t.due_at && dayOf(t.due_at) === today);
  const todayDone = dueToday.filter((t) => t.done_at).length;
  const openCount = new Map<string, number>();
  for (const t of open) if (t.assigned_to) openCount.set(t.assigned_to, (openCount.get(t.assigned_to) ?? 0) + 1);

  const when = (iso: string | null) => {
    if (!iso) return null;
    const day = dayOf(iso);
    const time = new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: farm.timezone });
    if (day === today) return `Today ${time}`;
    if (day < today) return `Overdue (${new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone })})`;
    return new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: farm.timezone });
  };

  return (
    <Screen>
      <PageHeader title="Team and tasks" subtitle="Who is doing what today.">
        <Button asChild size="lg" variant="outline">
          <Link href="/team/activity">
            <Activity /> Staff activity
          </Link>
        </Button>
      </PageHeader>
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-12">
        <div className="grid min-w-0 gap-[18px] lg:col-span-7">
          <Card title="Tasks" aside={dueToday.length ? `${todayDone} of ${dueToday.length} due today done` : `${doneToday.length} done today`}>
            {dueToday.length ? (
              <span className="mb-4 block h-[9px] overflow-hidden rounded-full bg-tint">
                <i className="block h-full rounded-full bg-leaf" style={{ width: `${(todayDone / dueToday.length) * 100}%` }} />
              </span>
            ) : null}
            {open.length || doneToday.length ? (
              <ul>
                {[...open, ...doneToday].map((t) => {
                  const done = Boolean(t.done_at);
                  const due = when(t.due_at);
                  return (
                    <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b py-3 last:border-b-0">
                      <span className="min-w-0 flex-1 basis-56">
                        <span className={`block leading-snug ${done ? "text-muted-foreground line-through" : ""}`}>{t.title}</span>
                        <small className="block text-muted-foreground">
                          {[t.assigned_to ? nameOf.get(t.assigned_to) ?? "Former staff" : "Anyone", t.field ? `field ${t.field.name}` : null, t.herd?.name, done ? "done" : due]
                            .filter(Boolean)
                            .join(" · ")}
                        </small>
                      </span>
                      <Pill tone={PRIORITY[t.priority]}>{t.priority[0].toUpperCase() + t.priority.slice(1)}</Pill>
                      <span className="flex gap-1">
                        <ActionButton action={setTaskDoneAction.bind(null, t.id, !done)} variant={done ? "ghost" : "outline"}>
                          {done ? "Not done" : "Done"}
                        </ActionButton>
                        {!done ? (
                          <ActionButton action={deleteTaskAction.bind(null, t.id)} variant="ghost" confirm={`Remove the task "${t.title}"?`}>
                            Remove
                          </ActionButton>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <Empty>No open tasks. Add one below.</Empty>
            )}
          </Card>

          <Card title="Add a task">
            <TaskForm
              today={today}
              people={people.map((p) => ({ value: p.user_id, label: p.name }))}
              fields={(fields ?? []).map((f) => ({ value: f.id, label: `${f.name}${f.crop ? ` · ${f.crop}` : ""}` }))}
              groups={(groups ?? []).map((g) => ({ value: g.id, label: g.name }))}
            />
          </Card>
        </div>

        <div className="grid min-w-0 gap-[18px] lg:col-span-5">
          <Card title="Team" aside={`${people.length} ${people.length === 1 ? "person" : "people"}`}>
            <ul>
              {people.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3 last:border-b-0">
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{m.name}</b>
                    <span className="block truncate text-sm text-muted-foreground">
                      {[m.job_title, `${openCount.get(m.user_id) ?? 0} open`].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  {isOwner && m.user_id !== user.id ? (
                    <span className="flex items-start gap-1">
                      <RoleSelect membershipId={m.id} role={m.role} name={m.name} />
                      <ActionButton action={removeMemberAction.bind(null, m.id)} variant="ghost" confirm={`Remove ${m.name} from the farm? They will no longer be able to sign in to it. What they recorded is kept.`}>
                        Remove
                      </ActionButton>
                    </span>
                  ) : (
                    <Pill tone="mute">{m.user_id === user.id ? `${ROLE[m.role]} (you)` : ROLE[m.role]}</Pill>
                  )}
                </li>
              ))}
            </ul>
          </Card>

          {isOwner ? (
            <>
              <Card title="Invite someone">
                <InviteForm farmName={farm.name} />
              </Card>
              <Card title="Waiting to join">
                {invites && invites.length ? (
                  <ul>
                    {invites.map((i) => (
                      <li key={i.id} className="flex items-center justify-between gap-3 border-b py-3 last:border-b-0">
                        <span className="min-w-0">
                          <b className="block truncate">{i.email}</b>
                          <span className="text-sm text-muted-foreground">
                            {ROLE[i.role]} · link expires {new Date(i.expires_at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                          </span>
                        </span>
                        <ActionButton action={cancelInviteAction.bind(null, i.id)} variant="ghost">
                          Cancel
                        </ActionButton>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty>No open invites.</Empty>
                )}
              </Card>
            </>
          ) : (
            <p className="rounded-xl bg-tint px-4 py-3 text-sm text-muted-foreground">Only the owner can invite people or change roles.</p>
          )}
        </div>
      </div>
    </Screen>
  );
}
