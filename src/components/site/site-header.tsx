import Link from "next/link";
import { BookDemoButton } from "./book-demo-button";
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
          <Link href="/login" className="rounded-lg px-2 py-2 max-[380px]:hidden text-[14.5px] font-medium sm:text-[15px] text-[#dcebd8] transition-colors hover:text-white sm:px-3">
            <span className="sm:hidden">Log in</span>
            <span className="hidden sm:inline">Farm login</span>
          </Link>
          <BookDemoButton size="sm" />
        </nav>
      </div>
    </header>
  );
}
