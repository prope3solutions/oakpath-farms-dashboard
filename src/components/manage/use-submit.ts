"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Result } from "./action-button";

/** Runs a server action from a form, then refreshes the page. */
export function useSubmit(action: (values: unknown) => Promise<Result>, onDone?: (r: Extract<Result, { ok: true }>) => void) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const submit = (values: unknown) => {
    setError(undefined);
    setMessage(undefined);
    start(async () => {
      const r = await action(values);
      if (!r.ok) return setError(r.error);
      setMessage(r.message);
      router.refresh();
      onDone?.(r);
    });
  };
  return { pending, error, message, submit };
}
