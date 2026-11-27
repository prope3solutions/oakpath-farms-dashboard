import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { signOutAction } from "@/app/(auth)/actions";
import { FarmBrand } from "@/components/farm-brand";
import { isManager, requireFarm } from "@/lib/farm";

// Worker side: one simple top bar, then big buttons. Phone first.
export default async function WorkerLayout({ children }: LayoutProps<"/home">) {
  const ctx = await requireFarm();
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 bg-forest px-4 py-3 text-white">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3">
          <FarmBrand farm={ctx.farm} size={36} />
          {isManager(ctx.role) ? (
            <Link
              href="/overview"
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-white/10 px-3 text-sm font-semibold"
            >
              <ArrowLeft className="size-4" /> Overview
            </Link>
          ) : (
            <form action={signOutAction}>
              <button className="min-h-11 shrink-0 rounded-xl bg-white/10 px-3 text-sm font-semibold">Sign out</button>
            </form>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-12">{children}</main>
    </div>
  );
}
