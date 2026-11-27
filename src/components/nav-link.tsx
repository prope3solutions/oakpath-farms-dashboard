"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sidebar link that marks itself as the current page, with an optional badge. */
export function NavLink({ href, children, count, countLabel }: { href: string; children: React.ReactNode; count?: number; countLabel?: string }) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-white aria-[current=page]:shadow-[inset_3px_0_0_var(--sun)] [&_svg]:size-5 [&_svg]:shrink-0"
    >
      {children}
      {count ? (
        <span className="ml-auto min-w-[22px] rounded-full bg-sun px-[7px] py-px text-center text-xs font-bold text-[#3a2900]" aria-label={countLabel}>
          {count}
        </span>
      ) : null}
    </Link>
  );
}
