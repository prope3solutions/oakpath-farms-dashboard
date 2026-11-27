import { Sprout } from "lucide-react";
import { APP_NAME } from "@/lib/app-config";

/** The platform's own mark (not a farm's). Used on the public site. */
export function PlatformMark({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span className={`flex min-w-0 items-center gap-2.5 ${className}`}>
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sun text-forest" aria-hidden="true">
        <Sprout className="size-5" />
      </span>
      <span className={`truncate font-heading text-[21px] leading-none font-medium ${tone === "light" ? "text-white" : "text-forest"}`}>{APP_NAME}</span>
    </span>
  );
}
