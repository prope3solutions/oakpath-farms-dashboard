"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";

type MenuState = { open: boolean; show: () => void; badge?: number };
const MenuContext = createContext<MenuState | null>(null);

/**
 * Phone / tablet menu: a drawer that slides in from the left over the page
 * (the page underneath does not move). Closes when you tap outside it, tap a
 * link, press Escape, or move to another page.
 *
 * The button that opens it is <MenuTrigger />, placed on each page's title
 * line, so there is no separate top bar on phones.
 */
export function MobileMenuProvider({ badge, brand, drawer, children }: { badge?: number; brand: React.ReactNode; drawer: React.ReactNode; children: React.ReactNode }) {
  const pathname = usePathname();
  // The menu counts as open only on the page where it was opened, so
  // navigating anywhere closes it without needing an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenOn(null);
        document.querySelector<HTMLButtonElement>("[data-menu-trigger]")?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden"; // keep the page from scrolling behind the drawer
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <MenuContext.Provider value={{ open, show: () => setOpenOn(pathname), badge }}>
      {children}

      {/* Dim layer behind the drawer; tapping it closes the menu. */}
      <div
        aria-hidden="true"
        onClick={() => setOpenOn(null)}
        className={`fixed inset-0 z-40 bg-[rgba(13,35,20,.45)] transition-opacity duration-250 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      <div
        id="mobile-menu"
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        tabIndex={-1}
        inert={!open}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) setOpenOn(null);
        }}
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-[min(300px,86vw)] flex-col gap-5 overflow-y-auto bg-sidebar px-3.5 pt-5 pb-5 text-sidebar-foreground shadow-[24px_0_48px_-24px_rgba(0,0,0,.5)] outline-none transition-transform duration-250 lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between gap-2 px-2">
          {brand}
          <button type="button" aria-label="Close menu" onClick={() => setOpenOn(null)} className="grid size-11 shrink-0 place-items-center rounded-xl bg-sidebar-accent text-white">
            <X className="size-5" />
          </button>
        </div>
        {drawer}
      </div>
    </MenuContext.Provider>
  );
}

/** The hamburger button. Shows on phones and tablets only. */
export function MenuTrigger() {
  const menu = useContext(MenuContext);
  if (!menu) return null;
  return (
    <button
      data-menu-trigger=""
      type="button"
      aria-label="Open menu"
      aria-expanded={menu.open}
      aria-controls="mobile-menu"
      onClick={menu.show}
      className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-forest text-white lg:hidden"
    >
      <Menu className="size-5" />
      {menu.badge ? <span className="absolute -top-1 -right-1 min-w-[19px] rounded-full bg-sun px-1 text-center text-[11px] font-bold text-[#3a2900]">{menu.badge}</span> : null}
    </button>
  );
}
