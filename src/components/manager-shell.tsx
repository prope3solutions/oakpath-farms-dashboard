import { Banknote, ClipboardPen, Egg, KeyRound, LayoutGrid, Leaf, LogOut, Package, Pill, Receipt, Settings, Syringe, Users, Wallet } from "lucide-react";
import { signOutAction } from "@/app/(auth)/actions";
import { FarmBrand } from "@/components/farm-brand";
import { MobileMenuProvider } from "@/components/mobile-menu";
import { NavLink } from "@/components/nav-link";
import type { FarmContext } from "@/lib/farm";

const ROLE_NAME = { owner: "Owner", manager: "Manager", worker: "Staff" } as const;

export type NavCounts = { fields_attention: number; low_stock: number; overdue_sales: number; open_tasks: number; salaries_due: number; rent_due: number; vaccines_due: number; medicine_due: number };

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
      <NavLink href="/vaccines" count={counts.vaccines_due} countLabel={`${counts.vaccines_due} vaccines due`}>
        <Syringe /> Vaccines
      </NavLink>
      <NavLink href="/medicine" count={counts.medicine_due} countLabel={`${counts.medicine_due} medicine doses due`}>
        <Pill /> Medicine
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
      <NavLink href="/rent" count={counts.rent_due} countLabel={`${counts.rent_due} rent payments due`}>
        <KeyRound /> Rent and lease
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
    <div className="flex items-center gap-2 border-t border-sidebar-border px-1 pt-3">
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-semibold text-white">{ctx.fullName}</p>
        <p className="text-xs text-sidebar-foreground/70">{ROLE_NAME[ctx.role]}</p>
      </div>
      <form action={signOutAction}>
        <button type="submit" aria-label="Sign out" title="Sign out" className="grid size-9 place-items-center rounded-lg text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-white">
          <LogOut className="size-[18px]" />
        </button>
      </form>
    </div>
  );
}

/** Frame for owner / manager screens: sidebar on desktop, menu on phones. */
export function ManagerShell({ ctx, counts, children }: { ctx: FarmContext; counts: NavCounts; children: React.ReactNode }) {
  const attention = counts.fields_attention + counts.low_stock + counts.overdue_sales + counts.salaries_due + counts.rent_due + counts.vaccines_due + counts.medicine_due;
  return (
    // On phones there is no top bar: the menu button sits on each page's title
    // line (see MenuTrigger) and the farm's name and logo are inside the menu.
    <MobileMenuProvider
      badge={attention}
      brand={<FarmBrand farm={ctx.farm} size={36} />}
      drawer={
        <>
          <Nav ctx={ctx} counts={counts} />
          <div className="mt-auto">
            <Account ctx={ctx} />
          </div>
        </>
      }
    >
      <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="sticky top-0 hidden h-dvh flex-col gap-4 overflow-y-auto bg-sidebar px-3.5 pt-5 pb-4 text-sidebar-foreground [scrollbar-width:none] lg:flex [&::-webkit-scrollbar]:hidden">
          <div className="px-2">
            <FarmBrand farm={ctx.farm} />
          </div>
          <Nav ctx={ctx} counts={counts} />
          <div className="mt-auto">
            <Account ctx={ctx} />
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </MobileMenuProvider>
  );
}
