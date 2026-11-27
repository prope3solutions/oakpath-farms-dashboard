"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { FormError, FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { farmNameSchema } from "@/lib/validation";
import { createFarmAction } from "../actions";

export function SetupForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const form = useForm<z.input<typeof farmNameSchema>>({
    resolver: zodResolver(farmNameSchema),
    defaultValues: { name: "" },
  });

  const onSubmit = form.handleSubmit((values) => {
    setError(undefined);
    startTransition(async () => {
      const result = await createFarmAction(values);
      if (result && !result.ok) setError(result.error);
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-4">
      <FormField
        id="name"
        label="Farm name"
        autoComplete="organization"
        error={form.formState.errors.name?.message}
        {...form.register("name")}
      />
      <FormError>{error}</FormError>
      <Button type="submit" size="touch" disabled={pending}>
        {pending ? "Creating…" : "Create farm"}
      </Button>
    </form>
  );
}
