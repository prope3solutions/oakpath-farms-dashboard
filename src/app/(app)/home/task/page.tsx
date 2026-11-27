import type { Metadata } from "next";
import { requireFarm } from "@/lib/farm";
import { createClient } from "@/lib/supabase/server";
import { type OpenTask, TaskList } from "./task-list";

export const metadata: Metadata = { title: "Log task done" };

export default async function TaskPage() {
  const { farm, user } = await requireFarm();
  const supabase = await createClient();
  // Tasks given to this person, plus unassigned farm tasks anyone can do.
  const { data } = await supabase
    .from("tasks")
    .select("id, title, due_at, priority, assigned_to, field:fields(name, crop), herd:livestock_groups(name)")
    .eq("farm_id", farm.id)
    .is("deleted_at", null)
    .is("done_at", null)
    .or(`assigned_to.eq.${user.id},assigned_to.is.null`)
    .order("due_at", { ascending: true, nullsFirst: false })
    .limit(50);

  const dayFmt = new Intl.DateTimeFormat("en-CA", { timeZone: farm.timezone });
  const today = dayFmt.format(new Date());
  const tasks: OpenTask[] = (data ?? []).map((t) => {
    let due: string | null = null;
    if (t.due_at) {
      const d = new Date(t.due_at);
      const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: farm.timezone });
      const day = dayFmt.format(d);
      due = day === today ? `Today ${time}` : day < today ? `Overdue, ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: farm.timezone })}` : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: farm.timezone });
    }
    return {
      id: t.id,
      title: t.title,
      due,
      priority: t.priority,
      where: t.field ? `Field ${t.field.name}` : t.herd ? t.herd.name : null,
      mine: t.assigned_to === user.id,
    };
  });
  return <TaskList tasks={tasks} />;
}
