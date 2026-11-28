import { APP_LOGO_IS_FIRST_LETTER, APP_LOGO_SHARP, APP_NAME, APP_NAME_AFTER_LOGO } from "@/lib/app-config";

/**
 * The platform's own logo and name (not a farm's), for the public site and
 * sign-in screens. When the mark is the first letter of the name (Oak Path's
 * sun circle is the "O"), the two sit together as one word: "(O)ak Path Farms",
 * and the sun rises into place and gently breathes.
 *
 * size "lg" is for the top bar of a page; "md" for the footer and small spots.
 */
export function PlatformMark({ tone = "light", size = "md", className = "" }: { tone?: "light" | "dark"; size?: "md" | "lg" | "xl"; className?: string }) {
  const letter = APP_LOGO_IS_FIRST_LETTER;
  const text = size === "xl" ? "text-[30px] min-[400px]:text-[34px] sm:text-[50px]" : size === "lg" ? "text-[22px] min-[400px]:text-[25px] sm:text-[34px]" : "text-[19px] sm:text-[22px]";
  return (
    <span role="img" aria-label={APP_NAME} className={`flex min-w-0 ${text} ${letter ? "items-baseline gap-[0.08em]" : "items-center gap-2 sm:gap-2.5"} ${className}`}>
      {/* Platform logo from config; plain img so any address works. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={APP_LOGO_SHARP}
        alt=""
        aria-hidden="true"
        width={38}
        height={38}
        // As a letter, the circle sits on the text's baseline, a little taller than the capitals (as in the wordmark).
        className={`shrink-0 object-contain ${letter ? "sun-mark size-[1.1em] translate-y-[0.12em]" : "size-8 sm:size-[38px]"}`}
      />
      <span aria-hidden="true" className={`truncate font-heading leading-none font-medium ${tone === "light" ? "text-white" : "text-forest"}`}>
        {APP_NAME_AFTER_LOGO}
      </span>
    </span>
  );
}
