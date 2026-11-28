import Link from "next/link";
import { PlatformMark } from "@/components/site/platform-mark";

/** Frame for sign-in, sign-up, setup and invite screens. */
export function AuthShell({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      {/* The green ends in one wide arc that dips behind the card, on phones and laptops (see .auth-arc). */}
      <header className="auth-arc relative isolate overflow-hidden bg-forest h-[321px] px-4 pt-10 text-center text-white sm:h-[236px] sm:pt-8">
        {/* Same sand texture as the landing page. */}
        <div aria-hidden="true" className="sand absolute inset-0 -z-10" />
        <Link href="/" className="inline-flex" aria-label="Home">
          <PlatformMark size="lg" />
        </Link>
      </header>
      <main className="relative -mt-[201px] flex flex-1 items-start justify-center px-4 pb-10 sm:-mt-[124px]">
        <div className="w-full max-w-[25rem] rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-24px_rgba(13,59,30,.45)] sm:p-8">
          <h1 className="text-3xl text-forest">{title}</h1>
          {intro ? <div className="mt-1.5 text-muted-foreground">{intro}</div> : null}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
