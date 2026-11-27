import { ClipboardPen, Egg, LayoutGrid, Leaf, Menu, Package, Receipt, Users, Wallet } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { FarmBrand } from "@/components/farm-brand";
import { NavLink } from "@/components/nav-link";
import type { FarmContext } from "@/lib/farm";

const ROLE_NAME = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;

// Screens from the mockup that are built in later phases.
const COMING = [
  { label: "Crops and fields", icon: Leaf },
  { label: "Livestock", icon: Egg },
  { label: "Inventory", icon: Package },
  { label: "Sales and orders", icon: Receipt },
  { label: "Expenses", icon: Wallet },
];

function Nav({ ctx }: { ctx: FarmContext }) {
  return (
    <nav aria-label="Sections" className="grid gap-1">
      <NavLink href="/overview">
        <LayoutGrid /> Overview
      </NavLink>
      <NavLink href="/home">
        <ClipboardPen /> Record work
      </NavLink>
      {ctx.role === "owner" ? (
        <NavLink href="/team">
          <Users /> Staff
        </NavLink>
      ) : null}
      <p className="mt-4 px-3 pb-1 text-xs font-semibold tracking-wider text-sidebar-foreground/60 uppercase">Coming next</p>
      {COMING.map(({ label, icon: Icon }) => (
        <span key={label} className="flex min-h-10 items-center gap-3 px-3 text-sidebar-foreground/45 [&_svg]:size-5">
          <Icon aria-hidden="true" /> {label}
        </span>
      ))}
    </nav>
  );
}

function Account({ ctx }: { ctx: FarmContext }) {
  return (
    <div className="rounded-xl bg-sidebar-accent/60 p-3 text-sm">
      <p className="truncate font-semibold text-white">{ctx.fullName}</p>
      <p className="text-sidebar-foreground/80">{ROLE_NAME[ctx.role]}</p>
      <form action={signOutAction}>
        <button className="mt-2 font-semibold text-sun underline-offset-4 hover:underline">Sign out</button>
      </form>
    </div>
  );
}

/** Frame for owner / manager screens: sidebar on desktop, menu on phones. */
export function ManagerShell({ ctx, children }: { ctx: FarmContext; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 bg-sidebar px-3.5 pt-6 pb-5 text-sidebar-foreground lg:flex">
        <div className="px-2">
          <FarmBrand farm={ctx.farm} />
        </div>
        <Nav ctx={ctx} />
        <div className="mt-auto">
          <Account ctx={ctx} />
        </div>
      </aside>

      {/* Phones and tablets: top bar with a drop-down menu (works without JavaScript). */}
      <header className="sticky top-0 z-30 bg-sidebar px-4 py-3 lg:hidden">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <FarmBrand farm={ctx.farm} size={36} />
            <span className="grid size-11 place-items-center rounded-xl bg-sidebar-accent text-white" aria-label="Menu">
              <Menu className="size-5" />
            </span>
          </summary>
          <div className="mt-3 grid gap-4 border-t border-sidebar-border pt-3 pb-1">
            <Nav ctx={ctx} />
            <Account ctx={ctx} />
          </div>
        </details>
      </header>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
