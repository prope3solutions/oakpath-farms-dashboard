import Link from "next/link";

// Building blocks for owner / manager screens, matching the mockup's
// card, KPI tile, pill and filter-chip styles.

export function Card({ title, aside, className = "", children, id }: { title?: string; aside?: React.ReactNode; className?: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className={`min-w-0 rounded-2xl border bg-card px-5 py-[18px] ${className}`}>
      {title ? (
        <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2.5">
          <h2 className="text-[23px]">{title}</h2>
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
export function Stat({ label, value, note, color }: { label: string; value: React.ReactNode; note?: React.ReactNode; color: string }) {
  return (
    <div className="relative min-w-0 overflow-hidden rounded-2xl border bg-white py-4 pr-[18px] pl-[22px]">
      <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: color }} aria-hidden="true" />
      <p className="font-medium text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-[28px] leading-tight font-bold tracking-[-.01em] tabular sm:text-[31px]">{value}</p>
      {note ? <p className="mt-1 text-[13px] text-muted-foreground">{note}</p> : null}
    </div>
  );
}

export function StatRow({ children }: { children: React.ReactNode }) {
  return <div className="mb-[18px] grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{children}</div>;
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
          className="flex min-h-10 items-center rounded-full border bg-white px-3.5 font-medium aria-[current=page]:border-forest-2 aria-[current=page]:bg-forest-2 aria-[current=page]:text-white"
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
    <Link href={href} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 font-semibold text-forest hover:bg-tint">
      <span aria-hidden="true">←</span> {children}
    </Link>
  );
}

/** Screen wrapper with the mockup's padding and max width. */
export function Screen({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto w-full max-w-[1380px] px-4 pt-5 pb-14 sm:px-8 sm:pt-6">{children}</main>;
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
