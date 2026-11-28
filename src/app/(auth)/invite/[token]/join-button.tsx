"use client";

import { useState, useTransition } from "react";
import { FormError } from "@/components/form-field";
import { PILL_PRIMARY } from "@/components/pill-button";
import { acceptInviteAction } from "../../actions";

export function JoinButton({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="grid gap-4">
      <FormError>{error}</FormError>
      <button
        type="button"
        disabled={pending}
        className={`${PILL_PRIMARY} w-full`}
        onClick={() =>
          startTransition(async () => {
            const result = await acceptInviteAction(token);
            if (result && !result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Joining…" : "Join"}
      </button>
    </div>
  );
}
