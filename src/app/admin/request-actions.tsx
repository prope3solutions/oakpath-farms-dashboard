"use client";

import { Check, Copy, Mail, Send } from "lucide-react";
import { LogoMark } from "@/components/logo-mark";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { whatsappNumber } from "@/lib/invite-link";
import { contrastWithWhite } from "@/lib/validation";
import { approveRequestAction, declineRequestAction } from "./actions";

type Props = {
  id: string;
  status: "new" | "approved" | "declined";
  firstName: string;
  farmName: string;
  email: string;
  phone: string;
  logoUrl: string | null;
  primary: string;
  accent: string;
  /** Link already made (approved requests whose owner has not joined yet). */
  link?: string;
  joined?: boolean;
  /** Set right after approving: whether the link was emailed. */
  emailed?: boolean;
};

/** Review the farm's look, approve or decline, then send the owner's link. */
export function RequestActions(p: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const ask = useConfirm();
  const [link, setLink] = useState(p.link);
  const emailed = p.emailed;
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);
  const [primary, setPrimary] = useState(p.primary);
  const [accent, setAccent] = useState(p.accent);

  if (p.joined) {
    return <p className="rounded-lg bg-good-bg px-3 py-2 text-sm font-semibold text-good">The owner has joined. Their farm is live.</p>;
  }

  if (link) {
    const message = `Hello ${p.firstName}, your farm "${p.farmName}" is ready. Open this link to choose your password and sign in: ${link}`;
    return (
      <div className="grid gap-2.5">
        <p className="text-sm font-semibold text-good">
          {emailed === true
            ? `Farm created and the link was emailed to ${p.email}. You can also send it another way.`
            : emailed === false
              ? `Farm created. The email did not go out, so send ${p.firstName} this link another way.`
              : `Send ${p.firstName} this link. It works once and lasts 30 days.`}
        </p>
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
              <Mail /> Email myself
            </a>
          </Button>
        </div>
      </div>
    );
  }

  if (p.status !== "new") return null;

  const tooLight = contrastWithWhite(primary) < 4.5;

  return (
    <div className="grid gap-3 rounded-xl border bg-canvas p-4">
      <p className="text-[15px] font-semibold">Their farm&apos;s look</p>
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-white" style={{ background: tooLight ? "#0D3B1E" : primary }}>
          {p.logoUrl ? (
            // Uploaded logo from the request.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.logoUrl} alt="Their logo" className="size-9 rounded-md bg-white object-contain p-0.5" />
          ) : (
            <LogoMark size={36} />
          )}
          <span className="font-heading text-[17px]">{p.farmName}</span>
        </div>
        {(
          [
            ["Main", primary, setPrimary],
            ["Accent", accent, setAccent],
          ] as const
        ).map(([label, value, set]) => (
          <label key={label} className="grid gap-1 text-sm font-medium">
            {label}
            <span className="flex items-center gap-2">
              <input type="color" value={value} onChange={(e) => set(e.target.value.toUpperCase())} className="h-10 w-12 cursor-pointer rounded-lg border border-input bg-white p-1" />
              <span className="font-mono text-xs">{value}</span>
            </span>
          </label>
        ))}
      </div>
      {tooLight ? <p className="text-sm font-medium text-bad">The main colour is too light for white text. Pick a darker one.</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="lg"
          disabled={pending || tooLight}
          onClick={() =>
            start(async () => {
              setError(undefined);
              const r = await approveRequestAction(p.id, { primary, accent });
              if (!r.ok) return setError(r.error);
              setLink(r.link);
              // It now belongs under Approved; go there with this card marked.
              router.push(`/admin?status=approved&done=${p.id}&emailed=${r.emailed ? 1 : 0}`);
            })
          }
        >
          {pending ? "Working…" : "Approve and create farm"}
        </Button>
        <Button
          type="button"
          size="lg"
          variant="ghost"
          disabled={pending}
          onClick={async () => {
            if (!(await ask.confirm({ title: "Decline this request?", message: `${p.farmName} will not get a farm. You can still contact them yourself.`, confirmLabel: "Yes, decline" }))) return;
            start(async () => {
              const r = await declineRequestAction(p.id);
              if (!r.ok) setError(r.error);
              router.refresh();
            });
          }}
        >
          Decline
        </Button>
      </div>
      {ask.dialog}
      {error ? <p className="text-sm font-medium text-bad">{error}</p> : null}
    </div>
  );
}
