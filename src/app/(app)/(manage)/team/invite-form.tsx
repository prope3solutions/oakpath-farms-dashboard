"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, Send } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { inviteSchema } from "@/lib/validation";
import { createInviteAction } from "./actions";

type Values = z.input<typeof inviteSchema>;

export function InviteForm({ farmName }: { farmName: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<{ link: string; email: string; emailed: boolean }>();
  const [copied, setCopied] = useState(false);
  const form = useForm<Values>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "worker", jobTitle: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(undefined);
    startTransition(async () => {
      const result = await createInviteAction(values);
      if (result.ok) {
        setDone({ link: result.link, email: result.email, emailed: result.emailed });
        form.reset();
      } else setError(result.error);
    });
  });

  if (done) {
    const message = `You have been invited to ${farmName}. Open this link to join: ${done.link}`;
    return (
      <div className="grid gap-4">
        <p role="status" className="rounded-xl bg-good-bg p-4 font-medium text-good">
          {done.emailed
            ? `Invite emailed to ${done.email}. You can also send them the link on WhatsApp. It works once and lasts 14 days.`
            : `Invite ready for ${done.email}. Send them this link. It works once and lasts 14 days.`}
        </p>
        <p className="rounded-lg border bg-tint px-3 py-2.5 text-sm break-all">{done.link}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="touch"
            onClick={async () => {
              await navigator.clipboard.writeText(done.link);
              setCopied(true);
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
          </Button>
          <Button asChild size="touch" variant="outline">
            <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
              <Send /> Send on WhatsApp
            </a>
          </Button>
          <Button type="button" size="touch" variant="ghost" onClick={() => { setDone(undefined); setCopied(false); }}>
            Invite someone else
          </Button>
        </div>
      </div>
    );
  }

  const errors = form.formState.errors;
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormField id="invite-email" label="Their email" type="email" inputMode="email" autoComplete="off"
        error={errors.email?.message} {...form.register("email")} />
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-[15px] font-semibold">What can they do?</legend>
        <RoleOption value="worker" title="Staff" text="Records stock, sales, expenses and tasks. Sees only their own entries." register={form.register("role")} />
        <RoleOption value="manager" title="Manager" text="Sees and edits everything in the farm, like you, but cannot invite staff." register={form.register("role")} />
      </fieldset>
      <FormField id="invite-job" label="Job title (optional)" placeholder="e.g. Poultry attendant" {...form.register("jobTitle")} />
      <FormError>{error}</FormError>
      <Button type="submit" size="touch" disabled={pending}>
        {pending ? "Creating…" : "Create invite link"}
      </Button>
    </form>
  );
}

function RoleOption({ value, title, text, register }: { value: string; title: string; text: string; register: ReturnType<ReturnType<typeof useForm<Values>>["register"]> }) {
  return (
    <Label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-white p-3 font-normal has-checked:border-forest has-checked:bg-tint">
      <input type="radio" value={value} className="mt-1 size-5 accent-[var(--forest)]" {...register} />
      <span>
        <b className="block font-semibold">{title}</b>
        <span className="text-sm text-muted-foreground">{text}</span>
      </span>
    </Label>
  );
}
