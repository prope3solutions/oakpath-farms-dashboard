import { APP_LOGO, APP_NAME } from "@/lib/app-config";

/** The platform's own logo and name (not a farm's). Used on the public site and sign-in screens. */
export function PlatformMark({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span className={`flex min-w-0 items-center gap-2 sm:gap-2.5 ${className}`}>
      {/* Platform logo from config; plain img so any address works. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={APP_LOGO} alt="" width={38} height={38} className="size-8 shrink-0 object-contain sm:size-[38px]" />
      <span className={`truncate font-heading text-[19px] leading-none sm:text-[22px] font-medium ${tone === "light" ? "text-white" : "text-forest"}`}>{APP_NAME}</span>
    </span>
  );
}
