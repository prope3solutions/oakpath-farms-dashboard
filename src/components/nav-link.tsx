"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Sidebar link that marks itself as the current page. */
export function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname();
  const current = path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className="flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-white aria-[current=page]:shadow-[inset_3px_0_0_var(--sun)] [&_svg]:size-5 [&_svg]:shrink-0"
    >
      {children}
    </Link>
  );
}
