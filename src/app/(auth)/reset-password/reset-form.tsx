"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { PILL_PRIMARY } from "@/components/pill-button";
import { newPasswordSchema } from "@/lib/validation";
import { newPasswordAction } from "../actions";

export function ResetForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const form = useForm<z.input<typeof newPasswordSchema>>({ resolver: zodResolver(newPasswordSchema), defaultValues: { password: "", confirm: "" } });
  const e = form.formState.errors;
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => {
        setError(undefined);
        start(async () => {
          const r = await newPasswordAction(values);
          if (r && !r.ok) setError(r.error);
        });
      })}
    >
      <FormField id="password" label="New password" type="password" autoComplete="new-password" hint="At least 8 characters." error={e.password?.message} {...form.register("password")} />
      <FormField id="confirm" label="Type it again" type="password" autoComplete="new-password" error={e.confirm?.message} {...form.register("confirm")} />
      <FormError>{error}</FormError>
      <button type="submit" disabled={pending} className={`${PILL_PRIMARY} w-full`}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}
