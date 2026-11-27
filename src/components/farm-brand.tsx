import { Sprout } from "lucide-react";
import type { FarmContext } from "@/lib/farm";

/** The farm's logo and name, read from the farms table. */
export function FarmBrand({ farm, size = 44 }: { farm: FarmContext["farm"]; size?: number }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {farm.logoUrl ? (
        // A farm's own uploaded logo; plain img so any URL works.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={farm.logoUrl} alt="" width={size} height={size} className="shrink-0 object-contain" />
      ) : (
        <span
          className="grid shrink-0 place-items-center rounded-full bg-sun text-forest"
          style={{ width: size, height: size }}
          aria-hidden="true"
        >
          <Sprout className="size-[55%]" />
        </span>
      )}
      <span className="truncate font-heading text-[22px] leading-tight font-medium text-white">{farm.name}</span>
    </div>
  );
}
