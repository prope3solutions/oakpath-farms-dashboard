"use client";

import { createContext, useContext, useState } from "react";
import { addDays } from "@/lib/periods";

/** The farm's "today" and how far back this person may go. Set once for the whole signed-in app. */
const EntryRules = createContext<{ today: string; maxBack: number } | null>(null);
export function EntryDateProvider({ today, maxBack, children }: { today: string; maxBack: number; children: React.ReactNode }) {
  return <EntryRules.Provider value={{ today, maxBack }}>{children}</EntryRules.Provider>;
}

const label = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/**
 * "Which day is this for?" Defaults to today and stays out of the way: one
 * quiet line with a Change button. Opens a date box that stops at today and at
 * `maxBack` days ago. Used by every entry form so backdating works the same
 * everywhere. `value` is a YYYY-MM-DD string; "" means today.
 */
export function EntryDate({ value, onChange, today: todayProp, maxBack: maxBackProp, id = "entry-date" }: { value: string; onChange: (v: string) => void; today?: string; maxBack?: number; id?: string }) {
  const rules = useContext(EntryRules);
  const today = todayProp ?? rules?.today ?? new Date().toISOString().slice(0, 10);
  const maxBack = maxBackProp ?? rules?.maxBack ?? 7;
  const [open, setOpen] = useState(false);
  const day = value || today;
  const isToday = day === today;
  return (
    <div className="grid gap-2 rounded-xl bg-tint/60 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[15px]">
          <span className="text-muted-foreground">For </span>
          <b>{isToday ? `today, ${label(today)}` : label(day)}</b>
        </p>
        <button
          type="button"
          onClick={() => {
            if (open && !isToday) onChange("");
            setOpen((o) => !o);
          }}
          className="min-h-9 rounded-lg px-2 text-[15px] font-semibold text-forest underline underline-offset-4"
        >
          {open ? (isToday ? "Close" : "Back to today") : "Change date"}
        </button>
      </div>
      {open ? (
        <div className="grid gap-1.5">
          <label htmlFor={id} className="text-[15px] font-semibold">
            Pick the day this happened
          </label>
          <input
            id={id}
            type="date"
            value={day}
            min={addDays(today, -maxBack)}
            max={today}
            onChange={(e) => onChange(e.target.value === today ? "" : e.target.value)}
            className="h-12 w-full rounded-lg border border-input bg-white px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
          />
          <p className="text-sm text-muted-foreground">
            {maxBack <= 7 ? `You can go back up to ${maxBack} days.` : "You can go back as far as you need."} Backdated entries are marked so the owner can see them.
          </p>
        </div>
      ) : null}
    </div>
  );
}
