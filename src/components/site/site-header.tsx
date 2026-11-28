import Link from "next/link";
import { PlatformMark } from "./platform-mark";

const LINKS = [
  { href: "/#owners", label: "For owners" },
  { href: "/#staff", label: "For staff" },
  { href: "/#how-it-works", label: "How it works" },
];

/** Top bar of the public site. Sits on the dark hero. */
export function SiteHeader() {
  return (
    <header className="relative z-20">
      <div className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="min-w-0 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-sun/60" aria-label="Home">
          <PlatformMark size="lg" />
        </Link>
        <nav aria-label="Main" className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ul className="mr-2 hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="rounded-lg px-3 py-2 text-[15px] font-medium text-[#dcebd8] transition-colors hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/login" className="rounded-lg px-2 py-2 text-[14.5px] font-medium sm:text-[15px] text-[#dcebd8] transition-colors hover:text-white sm:px-3">
            <span className="sm:hidden">Log in</span>
            <span className="hidden sm:inline">Partner login</span>
          </Link>
          <Link
            href="/demo"
            className="inline-flex h-10 items-center rounded-full bg-sun px-3.5 text-[14.5px] font-semibold whitespace-nowrap sm:text-[15px] text-forest transition-transform hover:-translate-y-px sm:h-11 sm:px-5"
          >
            Book a demo
          </Link>
        </nav>
      </div>
    </header>
  );
}
