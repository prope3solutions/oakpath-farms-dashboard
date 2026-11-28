import Link from "next/link";
import { PlatformMark } from "@/components/site/platform-mark";

/** Frame for sign-in, sign-up, setup and invite screens. */
export function AuthShell({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-canvas">
      <header
        className="relative isolate overflow-hidden bg-forest px-4 pt-10 pb-24 text-center text-white sm:pb-28"
        // One smooth arc from the left edge to the right edge: half the width across, 60-90px deep.
        style={{ borderBottomLeftRadius: "50% clamp(60px, 7vw, 90px)", borderBottomRightRadius: "50% clamp(60px, 7vw, 90px)" }}
      >
        {/* Same sand texture as the landing page. The bottom edge is one arc from side to side. */}
        <div aria-hidden="true" className="sand absolute inset-0 -z-10" />
        <Link href="/" className="inline-flex" aria-label="Home">
          <PlatformMark size="lg" />
        </Link>
      </header>
      <main className="relative -mt-9 flex flex-1 sm:-mt-20 items-start justify-center px-4 pb-10">
        <div className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-[0_18px_40px_-24px_rgba(13,59,30,.45)] sm:p-8">
          <h1 className="text-3xl text-forest">{title}</h1>
          {intro ? <div className="mt-1.5 text-muted-foreground">{intro}</div> : null}
          <div className="mt-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
