"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "cn";

/**
 * A card that opens and closes in place (instead of the browser's plain
 * <details>). The arrow at the front shows people it can be opened, and both
 * opening and closing slide smoothly. The content stays on the page while
 * closed, so a half-filled form keeps what was typed.
 *
 * `className` styles the whole card, `summaryClassName` the tappable header,
 * `bodyClassName` the space around the content.
 */
export function Disclosure({
  summary,
  defaultOpen = false,
  className,
  summaryClassName,
  bodyClassName,
  children,
}: {
  summary: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
  summaryClassName?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(defaultOpen);
  // While sliding, the content is clipped. Once fully open it is not, so a
  // drop-down inside a form is never cut off at the edge.
  const [settled, setSettled] = useState(defaultOpen);

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          if (open) setSettled(false);
          setOpen(!open);
        }}
        className={cn("flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50", summaryClassName)}
      >
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-tint text-forest">
          <ChevronDown className={cn("size-4 transition-transform duration-300 ease-out", open && "rotate-180")} strokeWidth={2.5} />
        </span>
        <span className="flex min-w-0 flex-1 items-center gap-2">{summary}</span>
      </button>

      <div
        id={id}
        inert={!open}
        onTransitionEnd={(e) => {
          if (open && e.target === e.currentTarget && e.propertyName === "grid-template-rows") setSettled(true);
        }}
        className={cn("grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none", open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}
      >
        <div className={cn("min-h-0", !(open && settled) && "overflow-hidden")}>
          <div className={bodyClassName}>{children}</div>
        </div>
      </div>
    </div>
  );
}
