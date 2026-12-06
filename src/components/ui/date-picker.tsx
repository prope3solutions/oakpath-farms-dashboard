"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "cn";

// The app's own calendar, used for every date (and month) field instead of
// the browser's. Values are plain text, "2026-12-06" or, in month mode,
// "2026-12", exactly like the native inputs gave, so forms did not change.
// A hidden text input still holds the value, so react-hook-form (register)
// and plain controlled use keep working.

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const parse = (v: string | undefined) => {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(v ?? "");
  return m ? { y: Number(m[1]), m: Number(m[2]) - 1, d: m[3] ? Number(m[3]) : 1 } : null;
};
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
/** Position of the 1st in a Monday-first week (0 to 6). */
const lead = (y: number, m: number) => (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7;
const todayIso = () => {
  const n = new Date();
  return iso(n.getFullYear(), n.getMonth(), n.getDate());
};

type Props = Omit<React.ComponentProps<"input">, "type" | "children"> & {
  /** "date" picks a day ("2026-12-06"); "month" picks a month ("2026-12"). */
  mode?: "date" | "month";
  invalid?: boolean;
  compact?: boolean;
};

export function DatePicker({ mode = "date", invalid, compact, className, id, disabled, min, max, ref, ...input }: Props) {
  const nativeRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popId = useId();
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const [flipUp, setFlipUp] = useState(false);
  const [current, setCurrent] = useState<string>(String(input.value ?? input.defaultValue ?? ""));
  const [view, setView] = useState<"days" | "months">(mode === "month" ? "months" : "days");
  const now = parse(todayIso())!;
  const picked = parse(current);
  const [shown, setShown] = useState({ y: (picked ?? now).y, m: (picked ?? now).m });
  const [focusDay, setFocusDay] = useState(picked?.d ?? now.d);
  const gridRef = useRef<HTMLDivElement>(null);

  // Pick up values set from outside (form defaults, reset, controlled value).
  // Runs every render on purpose: it only sets state when the value differs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const v = nativeRef.current?.value ?? "";
    if (v !== current) setCurrent(v);
  });

  useEffect(() => {
    if (!open) return;
    const away = (ev: PointerEvent) => {
      if (!rootRef.current?.contains(ev.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [open]);

  // Keep keyboard focus on the chosen day while the calendar is open.
  useEffect(() => {
    if (open && view === "days") gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${focusDay}"]`)?.focus();
  }, [open, view, focusDay, shown]);

  const lo = parse(min as string | undefined);
  const hi = parse(max as string | undefined);
  const dayOk = (y: number, m: number, d: number) => {
    const v = iso(y, m, d);
    return (!lo || v >= iso(lo.y, lo.m, lo.d)) && (!hi || v <= iso(hi.y, hi.m, hi.d));
  };
  const monthOk = (y: number, m: number) => (!lo || y * 12 + m >= lo.y * 12 + lo.m) && (!hi || y * 12 + m <= hi.y * 12 + hi.m);

  const openCalendar = () => {
    const base = parse(current) ?? now;
    setShown({ y: base.y, m: base.m });
    setFocusDay(base.d);
    setView(mode === "month" ? "months" : "days");
    const r = buttonRef.current?.getBoundingClientRect();
    if (r) {
      setAlignRight(r.left + 304 > window.innerWidth - 12);
      setFlipUp(window.innerHeight - r.bottom < 380 && r.top > 380);
    }
    setOpen(true);
  };

  const commit = (value: string) => {
    const el = nativeRef.current;
    if (el && el.value !== value) {
      // The native setter, so React sees the change and calls onChange.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    setCurrent(value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const moveMonth = (delta: number) => {
    const t = shown.y * 12 + shown.m + delta;
    setShown({ y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 });
  };

  const onDayKey = (ev: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (ev.key in steps) {
      ev.preventDefault();
      const d = new Date(Date.UTC(shown.y, shown.m, focusDay + steps[ev.key]));
      setShown({ y: d.getUTCFullYear(), m: d.getUTCMonth() });
      setFocusDay(d.getUTCDate());
    } else if (ev.key === "PageUp" || ev.key === "PageDown") {
      ev.preventDefault();
      moveMonth(ev.key === "PageUp" ? -1 : 1);
      setFocusDay((d) => Math.min(d, daysIn(shown.y, shown.m + (ev.key === "PageUp" ? -1 : 1))));
    }
  };

  const text = (() => {
    if (!picked) return "";
    if (mode === "month") return `${MONTHS[picked.m]} ${picked.y}`;
    return new Date(Date.UTC(picked.y, picked.m, picked.d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  })();

  const cells = Array.from({ length: lead(shown.y, shown.m) }, () => 0).concat(Array.from({ length: daysIn(shown.y, shown.m) }, (_, i) => i + 1));
  const today = todayIso();

  return (
    <div
      ref={rootRef}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
          buttonRef.current?.focus();
        }
      }}
    >
      <input
        {...input}
        ref={(el) => {
          nativeRef.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        type="text"
        tabIndex={-1}
        aria-hidden
        disabled={disabled}
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      />

      <button
        ref={buttonRef}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popId}
        data-invalid={invalid ? "" : undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openCalendar())}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-white text-left outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 data-[invalid]:border-destructive",
          compact ? "h-10 px-2.5 text-[15px]" : "h-11 px-3 text-base",
          className,
        )}
      >
        <span className={cn("truncate", !text && "text-muted-foreground")}>{text || (mode === "month" ? "Pick a month" : "Pick a date")}</span>
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
      </button>

      {open ? (
        <div
          id={popId}
          role="dialog"
          aria-label={mode === "month" ? "Choose a month" : "Choose a date"}
          className={cn(
            "absolute z-50 w-[min(304px,calc(100vw-24px))] rounded-2xl border bg-white p-3 shadow-[0_16px_40px_-12px_rgba(0,0,0,.3)] animate-in fade-in zoom-in-95 duration-150",
            alignRight ? "right-0" : "left-0",
            flipUp ? "bottom-full mb-1.5 origin-bottom" : "top-full mt-1.5 origin-top",
          )}
        >
          <div className="mb-2 flex items-center justify-between gap-1">
            <button
              type="button"
              aria-label={view === "days" ? "Previous month" : "Previous year"}
              onClick={() => (view === "days" ? moveMonth(-1) : setShown((s) => ({ ...s, y: s.y - 1 })))}
              className="grid size-9 place-items-center rounded-lg text-forest hover:bg-tint"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => mode === "date" && setView(view === "days" ? "months" : "days")}
              className={cn("rounded-lg px-2 py-1 font-heading text-[19px] text-forest", mode === "date" && "hover:bg-tint")}
            >
              {view === "days" ? `${MONTHS[shown.m]} ${shown.y}` : shown.y}
            </button>
            <button
              type="button"
              aria-label={view === "days" ? "Next month" : "Next year"}
              onClick={() => (view === "days" ? moveMonth(1) : setShown((s) => ({ ...s, y: s.y + 1 })))}
              className="grid size-9 place-items-center rounded-lg text-forest hover:bg-tint"
            >
              <ChevronRight className="size-5" />
            </button>
          </div>

          {view === "days" ? (
            <div ref={gridRef} onKeyDown={onDayKey}>
              <div className="grid grid-cols-7 text-center text-[12px] font-semibold text-muted-foreground">
                {DAYS.map((d) => (
                  <span key={d} className="py-1">
                    {d}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5">
                {cells.map((d, i) => {
                  if (!d) return <span key={`b${i}`} />;
                  const v = iso(shown.y, shown.m, d);
                  const ok = dayOk(shown.y, shown.m, d);
                  const on = v === current;
                  return (
                    <button
                      key={d}
                      type="button"
                      data-day={d}
                      disabled={!ok}
                      tabIndex={d === focusDay ? 0 : -1}
                      aria-pressed={on}
                      aria-label={new Date(Date.UTC(shown.y, shown.m, d)).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
                      onClick={() => commit(v)}
                      className={cn(
                        "mx-auto grid size-9 place-items-center rounded-full text-[15px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-forest/50",
                        ok ? "hover:bg-tint" : "cursor-not-allowed text-muted-foreground/40",
                        v === today && !on && "font-bold text-forest ring-1 ring-forest/40",
                        on && "bg-forest font-semibold text-white hover:bg-forest",
                      )}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {MONTHS.map((name, m) => {
                const ok = monthOk(shown.y, m);
                const on = mode === "month" ? current === `${shown.y}-${pad(m + 1)}` : picked?.y === shown.y && picked?.m === m;
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={!ok}
                    onClick={() => {
                      if (mode === "month") commit(`${shown.y}-${pad(m + 1)}`);
                      else {
                        setShown((s) => ({ ...s, m }));
                        setFocusDay((d) => Math.min(d, daysIn(shown.y, m)));
                        setView("days");
                      }
                    }}
                    className={cn("h-11 rounded-xl text-[15px] font-medium transition-colors", ok ? "hover:bg-tint" : "cursor-not-allowed text-muted-foreground/40", on && "bg-forest font-semibold text-white hover:bg-forest")}
                  >
                    {name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-2 flex items-center justify-between border-t pt-2 text-[14.5px] font-semibold">
            <button
              type="button"
              disabled={mode === "date" ? !dayOk(now.y, now.m, now.d) : !monthOk(now.y, now.m)}
              onClick={() => commit(mode === "month" ? `${now.y}-${pad(now.m + 1)}` : today)}
              className="rounded-lg px-2 py-1.5 text-forest hover:bg-tint disabled:opacity-40"
            >
              {mode === "month" ? "This month" : "Today"}
            </button>
            {current && !input.required ? (
              <button type="button" onClick={() => commit("")} className="rounded-lg px-2 py-1.5 text-muted-foreground hover:bg-tint">
                Clear
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
