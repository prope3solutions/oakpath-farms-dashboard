"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField, FormOk, SelectField } from "@/components/form-field";
import { useSubmit } from "@/components/manage/use-submit";
import { Button } from "@/components/ui/button";
import { taskSchema } from "@/lib/validation";
import { createTaskAction } from "./actions";

type Values = z.input<typeof taskSchema>;
type Option = { value: string; label: string };

export function TaskForm({ people, fields, groups, today }: { people: Option[]; fields: Option[]; groups: Option[]; today: string }) {
  const empty: Values = { title: "", assignedTo: "", fieldId: "", groupId: "", dueDate: today, dueTime: "", priority: "medium" };
  const form = useForm<Values>({ resolver: zodResolver(taskSchema), defaultValues: empty });
  const { pending, error, message, submit } = useSubmit(createTaskAction, () => form.reset(empty));
  const e = form.formState.errors;
  return (
    <form onSubmit={form.handleSubmit(() => submit(form.getValues()))} noValidate className="grid gap-4">
      <FormField id="t-title" label="Task" placeholder="e.g. Check pond 2 pump" error={e.title?.message} {...form.register("title")} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField id="t-who" label="Who" placeholder="Anyone" options={people} {...form.register("assignedTo")} />
        <SelectField
          id="t-priority"
          label="Priority"
          options={[
            { value: "high", label: "High" },
            { value: "medium", label: "Medium" },
            { value: "low", label: "Low" },
          ]}
          {...form.register("priority")}
        />
        <FormField id="t-date" label="Due date (optional)" type="date" error={e.dueDate?.message} {...form.register("dueDate")} />
        <FormField id="t-time" label="Time (optional)" type="time" error={e.dueTime?.message} {...form.register("dueTime")} />
        {fields.length ? <SelectField id="t-field" label="Field (optional)" placeholder="None" options={fields} {...form.register("fieldId")} /> : null}
        {groups.length ? <SelectField id="t-group" label="Livestock group (optional)" placeholder="None" options={groups} {...form.register("groupId")} /> : null}
      </div>
      <FormError>{error}</FormError>
      <FormOk>{message}</FormOk>
      <Button type="submit" size="touch" disabled={pending} className="justify-self-start">
        {pending ? "Adding…" : "Add task"}
      </Button>
    </form>
  );
}
