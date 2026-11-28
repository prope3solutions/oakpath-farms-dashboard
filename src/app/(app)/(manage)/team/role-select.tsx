"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Select } from "@/components/ui/select";
import { changeRoleAction } from "./actions";

/** Owner-only: change what a person can do. Saves on change. */
export function RoleSelect({ membershipId, role, name }: { membershipId: string; role: "owner" | "manager" | "worker"; name: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  const [value, setValue] = useState(role);
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Select
        compact
        options={[
          { value: "worker", label: "Staff" },
          { value: "manager", label: "Manager" },
          { value: "owner", label: "Owner" },
        ]}
        aria-label={`Role for ${name}`}
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value as typeof role;
          const previous = value;
          setValue(next);
          setError(undefined);
          start(async () => {
            const r = await changeRoleAction(membershipId, next);
            if (!r.ok) {
              setValue(previous);
              setError(r.error);
            } else router.refresh();
          });
        }}
        className="min-w-32"
      />
      {error ? <span role="alert" className="max-w-48 text-right text-xs font-medium text-bad">{error}</span> : null}
    </span>
  );
}
