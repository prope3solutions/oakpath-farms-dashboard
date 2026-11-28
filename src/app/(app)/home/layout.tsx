import { ArrowLeft, Settings } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { FarmBrand } from "@/components/farm-brand";
import { isManager, requireFarm } from "@/lib/farm";
import { getT } from "@/lib/i18n";

// Worker side: one simple top bar, then big buttons. Phone first.
export default async function WorkerLayout({ children }: LayoutProps<"/home">) {
  const ctx = await requireFarm();
  const t = await getT();
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 bg-forest px-4 py-3 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <FarmBrand farm={ctx.farm} size={36} />
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/home/settings" aria-label={t.settings} className="grid size-11 place-items-center rounded-xl bg-white/10">
              <Settings className="size-5" />
            </Link>
            {isManager(ctx.role) ? (
              <Link href="/overview" className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold">
                <ArrowLeft className="size-4" /> {t.overview}
              </Link>
            ) : (
              <form action={signOutAction}>
                <button className="min-h-11 shrink-0 rounded-xl bg-white/10 px-3 text-sm font-semibold">{t.signOut}</button>
              </form>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-12">{children}</main>
    </div>
  );
}
