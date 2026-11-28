import Link from "next/link";
import { whatsappNumber } from "@/lib/invite-link";
import { PlatformMark } from "./platform-mark";

// Contact details come from settings, so nothing is made up. A link only
// shows once its setting is filled in.
const WHATSAPP = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP?.trim();
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();

const LINK = "rounded transition-colors duration-200 hover:text-white focus-visible:text-white";

/** Short footer: the name and links on one row, the small print beneath. */
export function SiteFooter() {
  return (
    <footer className="bg-[#08261a] text-[#b9cdb9]">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-5 px-4 pt-7 pb-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <PlatformMark />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <Link href="/demo" className={LINK}>Book demo</Link>
          <Link href="/login" className={LINK}>Farm login</Link>
          <Link href="/#owners" className={LINK}>For owners</Link>
          <Link href="/#staff" className={LINK}>For staff</Link>
          <Link href="/#faq" className={LINK}>Questions</Link>
          {WHATSAPP ? (
            <a href={`https://wa.me/${whatsappNumber(WHATSAPP)}`} target="_blank" rel="noreferrer" className={LINK}>
              WhatsApp us
            </a>
          ) : null}
          {EMAIL ? (
            <a href={`mailto:${EMAIL}`} className={LINK}>
              {EMAIL}
            </a>
          ) : null}
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3.5 text-[13.5px] sm:px-6">
          <p>© {new Date().getFullYear()} Oak Path Farms · Built in Nigeria by Prope3 Solutions</p>
          <Link href="/#top" className={LINK}>
            Back to top
          </Link>
        </div>
      </div>
    </footer>
  );
}
