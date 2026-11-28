"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "cn";

export type SelectOption = { value: string; label: string };

type Props = Omit<React.ComponentProps<"select">, "children"> & {
  options: SelectOption[];
  /** Shown (and selectable) as an empty choice, e.g. "Anyone". */
  placeholder?: string;
  /** Smaller look for use inside lists and rows. */
  compact?: boolean;
  invalid?: boolean;
};

/**
 * The app's own drop-down, used everywhere instead of the browser's.
 * A hidden native <select> still holds the value, so react-hook-form
 * (register) and plain controlled use both keep working unchanged.
 */
export function Select({ options, placeholder, compact, invalid, className, id, disabled, ref, ...select }: Props) {
  const nativeRef = useRef<HTMLSelectElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<string>(String(select.value ?? select.defaultValue ?? ""));
  const [active, setActive] = useState(0);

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

  const all: SelectOption[] = placeholder !== undefined ? [{ value: "", label: placeholder }, ...options] : options;
  const chosen = all.find((o) => o.value === current);
  const showingPlaceholder = !chosen || chosen.value === "";

  const openList = () => {
    setActive(Math.max(0, all.findIndex((o) => o.value === current)));
    setOpen(true);
  };

  const pick = (value: string) => {
    const el = nativeRef.current;
    if (el && el.value !== value) {
      el.value = value;
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    setCurrent(value);
    setOpen(false);
    buttonRef.current?.focus();
  };

  const onKeyDown = (ev: React.KeyboardEvent) => {
    if (ev.key === "Escape") {
      if (open) {
        ev.preventDefault();
        setOpen(false);
      }
    } else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      if (!open) return openList();
      setActive((i) => Math.min(all.length - 1, Math.max(0, i + (ev.key === "ArrowDown" ? 1 : -1))));
    } else if ((ev.key === "Enter" || ev.key === " ") && open) {
      ev.preventDefault();
      pick(all[active].value);
    } else if (ev.key.length === 1 && /\S/.test(ev.key)) {
      const at = all.findIndex((o, i) => i > (open ? active : -1) && o.label.toLowerCase().startsWith(ev.key.toLowerCase()));
      if (at >= 0) {
        if (!open) openList();
        setActive(at);
      }
    }
  };

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <select
        {...select}
        ref={(el) => {
          nativeRef.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      >
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>

      <button
        ref={buttonRef}
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-haspopup="listbox"
        aria-invalid={invalid ? true : undefined}
        aria-label={select["aria-label"]}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : openList())}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-white text-left outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive",
          compact ? "h-10 px-2.5 text-sm font-semibold" : "h-11 px-3 text-base",
          className,
        )}
      >
        <span className={cn("truncate", showingPlaceholder && "text-muted-foreground")}>{chosen?.label || placeholder || "Choose…"}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-full right-0 left-0 z-50 mt-1.5 max-h-60 min-w-max overflow-auto rounded-xl border bg-white p-1 shadow-[0_16px_40px_-12px_rgba(0,0,0,.3)]"
        >
          {all.map((o, i) => {
            const on = o.value === current;
            return (
              <li
                key={o.value || "__none"}
                role="option"
                aria-selected={on}
                onPointerEnter={() => setActive(i)}
                onClick={() => pick(o.value)}
                ref={(el) => {
                  if (el && i === active) el.scrollIntoView({ block: "nearest" });
                }}
                className={cn(
                  "flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-[15px]",
                  i === active && "bg-tint",
                  on && "font-semibold text-forest",
                  o.value === "" && "text-muted-foreground",
                )}
              >
                <span className="truncate">{o.label}</span>
                {on ? <Check className="size-4 shrink-0" strokeWidth={3} /> : null}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
