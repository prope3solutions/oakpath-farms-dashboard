"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EntryDate } from "@/components/entry-date";
import { FormError, FormField, SelectField } from "@/components/form-field";
import { PhotoPicker } from "@/components/photo-picker";
import { Button } from "@/components/ui/button";
import { EntryHeader, issuesByPath, newEntryId } from "@/components/worker/entry-ui";
import { withUnit } from "@/lib/money";
import { doseSchema } from "@/lib/validation";
import { giveDoseAction, uploadPhotoAction } from "../actions";
import type { StockItem } from "../stock-form";

export type Dose = {
  groupId: string;
  groupName: string;
  stepId: string;
  title: string;
  route: string | null;
  remark: string | null;
  itemId: string | null;
  dueFrom: string;
  dueTo: string;
  status: "overdue" | "due" | "soon";
  kind: "vaccine" | "medicine" | "care";
};

const KIND = { vaccine: "Vaccine", medicine: "Medicine", care: "Care" } as const;

const LABEL = { overdue: "Overdue", due: "Due today", soon: "Coming up" } as const;
const TONE = { overdue: "bg-bad-bg text-bad", due: "bg-warn-bg text-warn-ink", soon: "bg-tint text-muted-foreground" } as const;

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** Doses due for every batch. Tap Given, say what was used, save. */
export function HealthList({ doses, items, hasSchedule, today, maxBack }: { doses: Dose[]; items: StockItem[]; hasSchedule: boolean; today: string; maxBack: number }) {
  const [open, setOpen] = useState<string>();
  const [given, setGiven] = useState<Set<string>>(new Set());
  const key = (d: Dose) => `${d.groupId}:${d.stepId}`;
  const left = doses.filter((d) => !given.has(key(d)));
  const urgent = left.filter((d) => d.status !== "soon");
  const soon = left.filter((d) => d.status === "soon");

  return (
    <>
      <EntryHeader title="Vaccines and medicine" intro="What each batch needs. Tap Given after you give it. Treated a sick pen? Use Medicine on the home screen." />
      {!hasSchedule ? (
        <p className="rounded-xl border border-dashed bg-white/60 p-4 text-muted-foreground">No schedule has been set up yet. Ask the owner or manager to add one under Livestock.</p>
      ) : null}
      {given.size ? (
        <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-good-bg px-4 py-3 font-semibold text-good">
          <Check className="size-5" strokeWidth={3} /> {given.size} marked as given. Thank you.
        </p>
      ) : null}
      {hasSchedule && urgent.length === 0 ? (
        <p className="mb-4 rounded-xl border-2 border-leaf bg-good-bg p-4 font-semibold text-good">Nothing due today. Well done.</p>
      ) : null}

      <ul className="grid gap-3">
        {urgent.map((d) => (
          <DoseCard key={key(d)} dose={d} items={items} today={today} maxBack={maxBack} open={open === key(d)} onOpen={() => setOpen(open === key(d) ? undefined : key(d))} onGiven={() => setGiven((g) => new Set(g).add(key(d)))} />
        ))}
      </ul>

      {soon.length ? (
        <>
          <h2 className="mt-8 mb-2 text-2xl text-forest">Coming up this week</h2>
          <ul className="grid gap-3">
            {soon.map((d) => (
              <DoseCard key={key(d)} dose={d} items={items} today={today} maxBack={maxBack} open={open === key(d)} onOpen={() => setOpen(open === key(d) ? undefined : key(d))} onGiven={() => setGiven((g) => new Set(g).add(key(d)))} />
            ))}
          </ul>
        </>
      ) : null}
    </>
  );
}

function DoseCard({ dose, items, today, maxBack, open, onOpen, onGiven }: { dose: Dose; items: StockItem[]; today: string; maxBack: number; open: boolean; onOpen: () => void; onGiven: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [id] = useState(newEntryId);
  const [v, setV] = useState({ itemId: dose.itemId ?? "", quantity: "", note: "", date: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string>();
  const [photo, setPhoto] = useState<string | null>(null);
  const item = items.find((i) => i.id === v.itemId);
  const dueWindow = dose.dueFrom === dose.dueTo ? fmt(dose.dueFrom) : `${fmt(dose.dueFrom)} to ${fmt(dose.dueTo)}`;

  const save = () => {
    const payload = { id, groupId: dose.groupId, stepId: dose.stepId, ...v };
    const check = doseSchema.safeParse(payload);
    if (!check.success) return setErrors(issuesByPath(check.error.issues));
    setErrors({});
    setError(undefined);
    start(async () => {
      const r = await giveDoseAction(payload, photo ?? undefined);
      if (!r.ok) return setError(r.error);
      onGiven();
      router.refresh();
    });
  };

  return (
    <li className={`rounded-2xl border-2 bg-white p-4 ${dose.status === "overdue" ? "border-bad/40" : "border-line"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg leading-snug font-semibold">{dose.title}</p>
          <p className="text-xs font-bold tracking-wide text-leaf uppercase">{KIND[dose.kind]}</p>
          <p className="text-muted-foreground">
            {dose.groupName}
            {dose.route ? ` · ${dose.route}` : ""}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">{dueWindow}</p>
          {dose.remark ? <p className="mt-1 text-sm">{dose.remark}</p> : null}
        </div>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${TONE[dose.status]}`}>{LABEL[dose.status]}</span>
      </div>

      {open ? (
        <div className="mt-4 grid gap-3 border-t pt-4">
          <SelectField
            id={`d-item-${dose.stepId}-${dose.groupId}`}
            label="What did you use from stock?"
            placeholder="Nothing from stock"
            options={items.map((i) => ({ value: i.id, label: `${i.name} (${withUnit(i.onHand, i.unit)} in stock)` }))}
            value={v.itemId}
            onChange={(e) => setV((now) => ({ ...now, itemId: e.target.value }))}
          />
          {item ? (
            <FormField
              id={`d-qty-${dose.stepId}-${dose.groupId}`}
              label={`How many ${item.unit}?`}
              inputMode="decimal"
              autoComplete="off"
              className="h-14 text-xl font-semibold"
              value={v.quantity}
              onChange={(e) => setV((now) => ({ ...now, quantity: e.target.value }))}
              error={errors.quantity}
              hint="This comes out of stock automatically."
            />
          ) : null}
          <FormField id={`d-note-${dose.stepId}-${dose.groupId}`} label="Note (optional)" value={v.note} onChange={(e) => setV((now) => ({ ...now, note: e.target.value }))} />
          <EntryDate id={`d-date-${dose.stepId}-${dose.groupId}`} value={v.date} onChange={(d) => setV((now) => ({ ...now, date: d }))} today={today} maxBack={maxBack} />
          <PhotoPicker label="Photo (optional): the vaccine bottle or label" upload={uploadPhotoAction} onChange={setPhoto} />
          <FormError>{error}</FormError>
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="touch" disabled={pending} onClick={save}>
              {pending ? "Saving…" : "Save as given"}
            </Button>
            <Button type="button" size="touch" variant="ghost" onClick={onOpen}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <Button type="button" size="touch" className="mt-4 w-full" onClick={onOpen}>
          <Check /> Given
        </Button>
      )}
    </li>
  );
}
