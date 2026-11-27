import Link from "next/link";
import { APP_DESCRIPTION } from "@/lib/app-config";
import { PlatformMark } from "./platform-mark";

export function SiteFooter() {
  return (
    <footer className="bg-[#08261a] text-[#b9cdb9]">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1fr_auto]">
        <div className="max-w-sm">
          <PlatformMark />
          <p className="mt-4 text-[15px]">{APP_DESCRIPTION}</p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2 text-[15px]">
          <Link href="/demo" className="hover:text-white">Book a demo</Link>
          <Link href="/login" className="hover:text-white">Partner login</Link>
          <Link href="/#owners" className="hover:text-white">For owners</Link>
          <Link href="/#how-it-works" className="hover:text-white">How it works</Link>
          <Link href="/#staff" className="hover:text-white">For staff</Link>
          <Link href="/#faq" className="hover:text-white">Questions</Link>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[1200px] px-4 py-5 text-sm sm:px-6">Built in Nigeria by Prope3 Solutions.</p>
      </div>
    </footer>
  );
}
