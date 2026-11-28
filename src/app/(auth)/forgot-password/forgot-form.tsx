"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { PILL_PRIMARY } from "@/components/pill-button";
import { forgotPasswordSchema } from "@/lib/validation";
import { forgotPasswordAction } from "../actions";

export function ForgotForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const form = useForm<z.input<typeof forgotPasswordSchema>>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  if (message) {
    return (
      <p role="status" className="rounded-xl bg-good-bg p-4 font-medium text-good">
        {message}
      </p>
    );
  }

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={form.handleSubmit((values) => {
        setError(undefined);
        start(async () => {
          const r = await forgotPasswordAction(values);
          if (r.ok) setMessage(r.message);
          else setError(r.error);
        });
      })}
    >
      <FormField id="email" label="Email" type="email" autoComplete="email" inputMode="email" error={form.formState.errors.email?.message} {...form.register("email")} />
      <FormError>{error}</FormError>
      <button type="submit" disabled={pending} className={`${PILL_PRIMARY} w-full`}>
        {pending ? "Sending…" : "Send me a link"}
      </button>
    </form>
  );
}
