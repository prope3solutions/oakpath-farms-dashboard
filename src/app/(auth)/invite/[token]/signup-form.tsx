"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { PILL_PRIMARY } from "@/components/pill-button";
import { type ActionResult, signupSchema } from "@/lib/validation";

type Values = z.input<typeof signupSchema>;

/**
 * Name, email, password. Used by owner sign-up and by invited staff
 * (who get their email filled in and locked).
 */
export function SignupForm({
  action,
  lockedEmail,
  knownName,
  submitLabel,
}: {
  action: (values: Values) => Promise<ActionResult>;
  lockedEmail?: string;
  /** A name we already have (the owner gave it when booking): then we do not ask again. */
  knownName?: string;
  submitLabel: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const form = useForm<Values>({
    resolver: zodResolver(signupSchema),
    defaultValues: { fullName: knownName ?? "", email: lockedEmail ?? "", password: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(undefined);
    startTransition(async () => {
      const result = await action(values);
      if (!result) return;
      if (result.ok) setMessage(result.message);
      else setError(result.error);
    });
  });

  if (message) {
    return (
      <p role="status" className="rounded-xl bg-good-bg p-4 font-medium text-good">
        {message}
      </p>
    );
  }

  const errors = form.formState.errors;
  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      {knownName ? null : <FormField id="fullName" label="Your name" autoComplete="name" error={errors.fullName?.message} {...form.register("fullName")} />}
      <FormField
        id="email"
        label="Email"
        type="email"
        autoComplete="username"
        inputMode="email"
        readOnly={Boolean(lockedEmail)}
        className={lockedEmail ? "bg-tint" : undefined}
        error={errors.email?.message}
        {...form.register("email")}
      />
      <FormField
        id="password"
        label="Choose a password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters."
        error={errors.password?.message}
        {...form.register("password")}
      />
      <FormError>{error}</FormError>
      <button type="submit" disabled={pending} className={`${PILL_PRIMARY} w-full`}>
        {pending ? "Please wait…" : submitLabel}
      </button>
    </form>
  );
}
