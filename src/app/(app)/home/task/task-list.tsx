"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { z } from "zod";
import { EntryDate } from "@/components/entry-date";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { EntryHeader, newEntryId, SavedPanel } from "@/components/worker/entry-ui";
import { adHocTaskSchema } from "@/lib/validation";
import { completeTask, logAdHocTask, type SaveResult } from "../actions";

export type OpenTask = { id: string; title: string; where: string | null; due: string | null; priority: "high" | "medium" | "low"; mine: boolean };

const PRIORITY = { high: "bg-bad-bg text-bad", medium: "bg-warn-bg text-warn-ink", low: "bg-tint text-muted-foreground" } as const;

export function TaskList({ tasks }: { tasks: OpenTask[] }) {
  const router = useRouter();
  const [saved, setSaved] = useState<Extract<SaveResult, { ok: true }>>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState<string>();
  // Hide finished tasks at once instead of waiting for the list to reload.
  const [finished, setFinished] = useState<string[]>([]);
  const open = tasks.filter((t) => !finished.includes(t.id));
  const [, startTransition] = useTransition();

  const done = (taskId: string) => {
    setError(undefined);
    setBusy(taskId);
    startTransition(async () => {
      const result = await completeTask(taskId);
      setBusy(undefined);
      if (result.ok) {
        setFinished((ids) => [...ids, taskId]);
        setSaved(result);
      } else setError(result.error);
    });
  };

  if (saved) {
    return (
      <>
        <EntryHeader title="Log task done" />
        <SavedPanel message={saved.detail ?? saved.message} detail="Marked as done." againLabel="Log another task" onAgain={() => { setSaved(undefined); router.refresh(); }} />
      </>
    );
  }

  return (
    <>
      <EntryHeader title="Log task done" intro="Tap Done on the job you finished." />
      <FormError>{error}</FormError>
      {open.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">No open tasks for you right now.</p>
      ) : (
        <ul className="grid gap-2">
          {open.map((t) => (
            <li key={t.id} className="flex items-center gap-3 rounded-xl border-2 border-line bg-white p-3.5">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{t.title}</span>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold capitalize ${PRIORITY[t.priority]}`}>{t.priority}</span>
                  {t.due ? <span>{t.due}</span> : null}
                  {t.where ? <span>· {t.where}</span> : null}
                  {!t.mine ? <span>· anyone</span> : null}
                </span>
              </span>
              <Button size="touch" className="shrink-0 bg-leaf px-4 hover:bg-leaf/85" disabled={busy !== undefined} onClick={() => done(t.id)}>
                <Check /> {busy === t.id ? "…" : "Done"}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AdHocTask onSaved={setSaved} />
    </>
  );
}

/** "Did something that wasn't on the list?" */
function AdHocTask({ onSaved }: { onSaved: (r: Extract<SaveResult, { ok: true }>) => void }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const form = useForm<z.input<typeof adHocTaskSchema>>({ resolver: zodResolver(adHocTaskSchema), defaultValues: { id: newEntryId(), title: "", date: "" } });
  const date = useWatch({ control: form.control, name: "date" });
  const onSubmit = form.handleSubmit(() => {
    setError(undefined);
    startTransition(async () => {
      const result = await logAdHocTask(form.getValues());
      if (result.ok) {
        form.reset({ id: newEntryId(), title: "", date: "" });
        onSaved(result);
      } else setError(result.error);
    });
  });
  return (
    <form onSubmit={onSubmit} noValidate className="mt-8 grid gap-3 rounded-2xl border bg-card p-4">
      <h2 className="text-xl text-forest">Did something not on the list?</h2>
      <FormField id="title" label="What did you do?" autoComplete="off" placeholder="e.g. Fixed the pen gate" error={form.formState.errors.title?.message} {...form.register("title")} />
      <EntryDate value={date ?? ""} onChange={(d) => form.setValue("date", d)} />
      <FormError>{error}</FormError>
      <Button type="submit" size="touch" disabled={pending}>{pending ? "Saving…" : "Save as done"}</Button>
    </form>
  );
}
