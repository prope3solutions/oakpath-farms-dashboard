import { ClipboardPen, Egg, LayoutGrid, Leaf, Menu, Package, Receipt, Settings, Users, Wallet } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { FarmBrand } from "@/components/farm-brand";
import { NavLink } from "@/components/nav-link";
import type { FarmContext } from "@/lib/farm";

const ROLE_NAME = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;

export type NavCounts = { fields_attention: number; low_stock: number; overdue_sales: number; open_tasks: number };

function Nav({ ctx, counts }: { ctx: FarmContext; counts: NavCounts }) {
  return (
    <nav aria-label="Sections" className="grid gap-1">
      <NavLink href="/overview">
        <LayoutGrid /> Overview
      </NavLink>
      <NavLink href="/fields" count={counts.fields_attention} countLabel={`${counts.fields_attention} need attention`}>
        <Leaf /> Crops and fields
      </NavLink>
      <NavLink href="/livestock">
        <Egg /> Livestock
      </NavLink>
      <NavLink href="/inventory" count={counts.low_stock} countLabel={`${counts.low_stock} running low`}>
        <Package /> Inventory
      </NavLink>
      <NavLink href="/sales" count={counts.overdue_sales} countLabel={`${counts.overdue_sales} overdue`}>
        <Receipt /> Sales and orders
      </NavLink>
      <NavLink href="/expenses">
        <Wallet /> Expenses
      </NavLink>
      <NavLink href="/team">
        <Users /> Team and tasks
      </NavLink>
      <div className="my-2 border-t border-sidebar-border" />
      <NavLink href="/home">
        <ClipboardPen /> Record work
      </NavLink>
      {ctx.role === "owner" ? (
        <NavLink href="/settings">
          <Settings /> Farm settings
        </NavLink>
      ) : null}
    </nav>
  );
}

function Account({ ctx }: { ctx: FarmContext }) {
  return (
    <div className="rounded-xl bg-sidebar-accent/60 p-3 text-sm">
      <p className="truncate font-semibold text-white">{ctx.fullName}</p>
      <p className="text-sidebar-foreground/80">{ROLE_NAME[ctx.role]}</p>
      <form action={signOutAction}>
        <button className="mt-2 min-h-8 font-semibold text-sun underline-offset-4 hover:underline">Sign out</button>
      </form>
    </div>
  );
}

/** Frame for owner / manager screens: sidebar on desktop, menu on phones. */
export function ManagerShell({ ctx, counts, children }: { ctx: FarmContext; counts: NavCounts; children: React.ReactNode }) {
  const attention = counts.fields_attention + counts.low_stock + counts.overdue_sales;
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto bg-sidebar px-3.5 pt-6 pb-5 text-sidebar-foreground lg:flex">
        <div className="px-2">
          <FarmBrand farm={ctx.farm} />
        </div>
        <Nav ctx={ctx} counts={counts} />
        <div className="mt-auto">
          <Account ctx={ctx} />
        </div>
      </aside>

      {/* Phones and tablets: top bar with a drop-down menu (works without JavaScript). */}
      <header className="sticky top-0 z-30 bg-sidebar px-4 py-3 lg:hidden">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
            <FarmBrand farm={ctx.farm} size={36} />
            <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-sidebar-accent text-white" aria-label="Menu">
              <Menu className="size-5" />
              {attention ? (
                <span className="absolute -top-1 -right-1 min-w-[19px] rounded-full bg-sun px-1 text-center text-[11px] font-bold text-[#3a2900]">{attention}</span>
              ) : null}
            </span>
          </summary>
          <div className="mt-3 grid max-h-[calc(100dvh-80px)] gap-4 overflow-y-auto border-t border-sidebar-border pt-3 pb-1">
            <Nav ctx={ctx} counts={counts} />
            <Account ctx={ctx} />
          </div>
        </details>
      </header>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
