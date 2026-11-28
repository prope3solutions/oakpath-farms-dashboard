"use client";

import { useState, useTransition } from "react";
import { FormError } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { acceptInviteAction } from "../../actions";

export function JoinButton({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="grid gap-4">
      <FormError>{error}</FormError>
      <Button
        variant="brand"
        size="cta"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await acceptInviteAction(token);
            if (result && !result.ok) setError(result.error);
          })
        }
      >
        {pending ? "Joining…" : "Join"}
      </Button>
    </div>
  );
}
