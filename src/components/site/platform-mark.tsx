import { APP_LOGO, APP_LOGO_IS_FIRST_LETTER, APP_NAME, APP_NAME_AFTER_LOGO } from "@/lib/app-config";

/**
 * The platform's own logo and name (not a farm's), for the public site and
 * sign-in screens. When the mark is the first letter of the name (Oak Path's
 * sun circle is the "O"), the two sit together as one word: "(O)ak Path Farms".
 */
export function PlatformMark({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  const letter = APP_LOGO_IS_FIRST_LETTER;
  return (
    <span role="img" aria-label={APP_NAME} className={`flex min-w-0 ${letter ? "items-baseline gap-[2px]" : "items-center gap-2 sm:gap-2.5"} ${className}`}>
      {/* Platform logo from config; plain img so any address works. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={APP_LOGO}
        alt=""
        aria-hidden="true"
        width={38}
        height={38}
        // As a letter, the circle sits on the text's baseline, a little taller than the capitals (as in the wordmark).
        className={`shrink-0 object-contain ${letter ? "size-[21px] translate-y-[2px] sm:size-[24px] sm:translate-y-[3px]" : "size-8 sm:size-[38px]"}`}
      />
      <span
        aria-hidden="true"
        className={`truncate font-heading text-[19px] leading-none font-medium sm:text-[22px] ${tone === "light" ? "text-white" : "text-forest"}`}
      >
        {APP_NAME_AFTER_LOGO}
      </span>
    </span>
  );
}
