import Link from "next/link";
import { MenuTrigger } from "@/components/mobile-menu";

// Building blocks for owner / manager screens, matching the mockup's
// card, KPI tile, pill and filter-chip styles.

export function Card({ title, aside, className = "", children, id }: { title?: string; aside?: React.ReactNode; className?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={`min-w-0 rounded-2xl bg-card px-4 py-4 shadow-[0_1px_2px_rgba(16,40,24,.05),0_10px_28px_-14px_rgba(16,40,24,.18)] ring-1 ring-black/[.04] sm:px-5 ${className}`}>
      {title ? (
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2.5">
          <h2 className="text-[21px]">{title}</h2>
          {aside ? <span className="text-[13px] text-muted-foreground">{aside}</span> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed px-4 py-6 text-center text-muted-foreground">{children}</p>;
}

/** Simple KPI tile (no sparkline): label, big value, optional note. */
export function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: React.ReactNode; /** Ignored: tiles no longer carry a coloured edge. */ color?: string }) {
  return (
    <div className="min-w-0 rounded-2xl bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,40,24,.05),0_10px_28px_-14px_rgba(16,40,24,.18)] ring-1 ring-black/[.04]">
      <p className="text-[13.5px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[24px] leading-tight font-bold tracking-[-.01em] tabular sm:text-[26px]">{value}</p>
      {note ? <p className="mt-0.5 text-[12.5px] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">{children}</div>;
}

const PILL = {
  good: "bg-good-bg text-[#1F6B2C]",
  warn: "bg-warn-bg text-warn-ink",
  bad: "bg-bad-bg text-bad",
  mute: "bg-tint text-[#4C6053]",
} as const;
export type PillTone = keyof typeof PILL;

export function Pill({ tone, children }: { tone: PillTone; children: React.ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${PILL[tone]}`}>
      <span className="size-[7px] rounded-full bg-current" aria-hidden="true" />
      {children}
    </span>
  );
}

/** Filter chips as plain links (work without JavaScript). */
export function Chips({ label, items }: { label: string; items: { href: string; text: string; count?: number; current: boolean }[] }) {
  return (
    <nav aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {items.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          aria-current={c.current ? "page" : undefined}
          className="flex min-h-9 items-center rounded-full border bg-white px-3.5 text-[14.5px] font-medium aria-[current=page]:border-forest-2 aria-[current=page]:bg-forest-2 aria-[current=page]:text-white"
        >
          {c.text}
          {c.count !== undefined ? <em className="ml-1 not-italic opacity-70">{c.count}</em> : null}
        </Link>
      ))}
    </nav>
  );
}

/** Small "back to list" link above a detail page title. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <MenuTrigger />
      <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-forest hover:bg-tint lg:-ml-2">
        <span aria-hidden="true">←</span> {children}
      </Link>
    </div>
  );
}

/** Screen wrapper with the mockup's padding and max width. */
export function Screen({ children }: { children: React.ReactNode }) {
  return <main className="w-full px-4 pt-5 pb-14 sm:px-6 sm:pt-6">{children}</main>;
}

/** A list row that works on phones and desktop (instead of a wide table). */
export function Row({ children, href }: { children: React.ReactNode; href?: string }) {
  const cls = "flex flex-wrap items-center gap-x-4 gap-y-1.5 border-b px-1 py-3 last:border-b-0";
  return href ? (
    <li>
      <Link href={href} className={`${cls} rounded-lg hover:bg-canvas`}>
        {children}
      </Link>
    </li>
  ) : (
    <li className={cls}>{children}</li>
  );
}
