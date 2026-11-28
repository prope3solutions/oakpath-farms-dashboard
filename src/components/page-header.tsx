import { MenuTrigger } from "@/components/mobile-menu";

/** Page title block, matching the mockup's header. */
export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-6">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <MenuTrigger />
          <h1 className="text-[30px] leading-tight text-forest sm:text-[38px]">{title}</h1>
        </div>
        {subtitle ? <p className="mt-1 text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </header>
  );
}
