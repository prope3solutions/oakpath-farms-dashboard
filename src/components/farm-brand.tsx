import { LogoMark } from "@/components/logo-mark";
import type { FarmContext } from "@/lib/farm";

/** The farm's logo and name, read from the farms table. */
export function FarmBrand({ farm, size = 44, hideName = false }: { farm: FarmContext["farm"]; size?: number; /** Logo only. The name stays available to screen readers. */ hideName?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {farm.logoUrl ? (
        // A farm's own uploaded logo; plain img so any URL works.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={farm.logoUrl} alt="" width={size} height={size} className="shrink-0 object-contain" />
      ) : (
        <LogoMark size={size} />
      )}
      <span className={hideName ? "sr-only" : "truncate font-heading text-[22px] leading-tight font-medium text-white"}>{farm.name}</span>
    </div>
  );
}
