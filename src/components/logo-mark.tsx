import { APP_LOGO_SHARP } from "@/lib/app-config";

/**
 * The platform's logo mark, used wherever a small logo is needed and no
 * farm logo exists (replaces the old plant icon). `size` is in pixels.
 */
export function LogoMark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    // Platform logo from config; plain img so any address works.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={APP_LOGO_SHARP} alt="" aria-hidden="true" width={size} height={size} className={`shrink-0 object-contain ${className}`} style={{ width: size, height: size }} />
  );
}
