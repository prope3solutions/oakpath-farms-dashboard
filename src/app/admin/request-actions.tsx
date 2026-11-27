"use client";

import { Check, Copy, Mail, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { whatsappNumber } from "@/lib/invite-link";
import { approveRequestAction, declineRequestAction } from "./actions";

type Props = {
  id: string;
  status: "new" | "approved" | "declined";
  firstName: string;
  farmName: string;
  email: string;
  phone: string;
  /** Link already made (approved requests whose owner has not joined yet). */
  link?: string;
  joined?: boolean;
};

/** Approve / decline, then the owner's link with ways to send it. */
export function RequestActions(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [link, setLink] = useState(p.link);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  if (p.joined) {
    return <p className="rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good">The owner has joined. Their farm is live.</p>;
  }

  if (link) {
    const message = `Hello ${p.firstName}, your farm "${p.farmName}" is ready. Open this link to choose your password and sign in: ${link}`;
    return (
      <div className="grid gap-2.5">
        <p className="text-sm font-semibold text-good">Farm created. Send {p.firstName} this link. It works once and lasts 30 days.</p>
        <p className="rounded-lg border bg-tint px-3 py-2 font-mono text-[13px] break-all">{link}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
            }}
          >
            {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy link"}
          </Button>
          <Button asChild variant="outline">
            <a href={`https://wa.me/${whatsappNumber(p.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer">
              <Send /> WhatsApp
            </a>
          </Button>
          <Button asChild variant="outline">
            <a href={`mailto:${p.email}?subject=${encodeURIComponent(`Your farm ${p.farmName} is ready`)}&body=${encodeURIComponent(message)}`}>
              <Mail /> Email
            </a>
          </Button>
        </div>
      </div>
    );
  }

  if (p.status !== "new") return null;

  const run = (fn: () => Promise<{ ok: true; link?: string } | { ok: false; error: string }>) =>
    start(async () => {
      setError(undefined);
      const r = await fn();
      if (!r.ok) setError(r.error);
      else if (r.link) setLink(r.link);
      router.refresh();
    });

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="lg" disabled={pending} onClick={() => run(() => approveRequestAction(p.id))}>
          {pending ? "Working…" : "Approve and create farm"}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="ghost"
          disabled={pending}
          onClick={() => {
            if (window.confirm(`Decline the request from ${p.farmName}?`)) run(() => declineRequestAction(p.id));
          }}
        >
          Decline
        </Button>
      </div>
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}
