import { Banknote, ClipboardPen, Egg, LayoutGrid, Leaf, Package, Receipt, Settings, Users, Wallet } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { FarmBrand } from "@/components/farm-brand";
import { MobileMenu } from "@/components/mobile-menu";
import { NavLink } from "@/components/nav-link";
import type { FarmContext } from "@/lib/farm";

const ROLE_NAME = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;

export type NavCounts = { fields_attention: number; low_stock: number; overdue_sales: number; open_tasks: number; salaries_due: number };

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
      <NavLink href="/salaries" count={counts.salaries_due} countLabel={`${counts.salaries_due} salaries due`}>
        <Banknote /> Salaries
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
  const attention = counts.fields_attention + counts.low_stock + counts.overdue_sales + counts.salaries_due;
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

      {/* Phones and tablets: top bar; the menu slides in from the left over the page. */}
      <header className="sticky top-0 z-30 flex items-center gap-3 bg-sidebar px-4 py-3 lg:hidden">
        {/* The button is on the left, where the menu slides out from. */}
        <MobileMenu badge={attention} brand={<FarmBrand farm={ctx.farm} size={36} />}>
          <Nav ctx={ctx} counts={counts} />
          <div className="mt-auto">
            <Account ctx={ctx} />
          </div>
        </MobileMenu>
        <div className="min-w-0 flex-1">
          <FarmBrand farm={ctx.farm} size={36} />
        </div>
      </header>

      <div className="min-w-0">{children}</div>
    </div>
  );
}
