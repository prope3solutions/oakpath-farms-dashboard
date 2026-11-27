"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";

export type Result = { ok: true; message?: string } | { ok: false; error: string };

/**
 * One-tap action (Mark paid, Remove, Undo entry...). Runs a server action,
 * refreshes the page and shows any error next to the button. Pass `confirm`
 * for anything that removes data.
 */
export function ActionButton({
  action,
  children,
  confirm,
  variant = "outline",
  size = "sm",
  className,
}: {
  action: () => Promise<Result>;
  children: React.ReactNode;
  confirm?: string;
  variant?: "default" | "outline" | "ghost" | "destructive" | "secondary";
  size?: "sm" | "default" | "lg" | "touch";
  className?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setError(undefined);
          start(async () => {
            const r = await action();
            if (!r.ok) setError(r.error);
            else router.refresh();
          });
        }}
      >
        {pending ? "…" : children}
      </Button>
      {error ? <span role="alert" className="max-w-56 text-right text-xs font-medium text-bad">{error}</span> : null}
    </span>
  );
}
