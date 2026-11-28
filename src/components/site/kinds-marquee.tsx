import Image, { type StaticImageData } from "next/image";

export type Kind = { label: string; photo: StaticImageData };

function Row({ kinds, hidden = false }: { kinds: Kind[]; hidden?: boolean }) {
  return (
    <ul className="flex shrink-0 gap-10 pr-10" aria-hidden={hidden || undefined}>
      {kinds.map(({ label, photo }, i) => (
        <li key={`${label}-${i}`} className="flex w-[120px] shrink-0 flex-col items-center gap-3 text-center">
          <span className="relative block size-[112px] overflow-hidden rounded-full ring-2 ring-line">
            <Image src={photo} alt="" sizes="112px" className="object-cover" fill />
          </span>
          <span className="text-[15px] leading-tight font-semibold text-forest">{label}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The kinds of farm, as photos, drifting left to right without stopping
 * (pauses on hover). The list is doubled so the loop has no gap. With reduced
 * motion it stands still and can be scrolled.
 */
export function KindsMarquee({ kinds }: { kinds: Kind[] }) {
  const full = [...kinds, ...kinds];
  return (
    <div className="marquee overflow-x-auto [mask-image:linear-gradient(to_right,transparent,black_6%,black_94%,transparent)] motion-safe:overflow-hidden" aria-label="Kinds of farm">
      <div className="marquee-track flex w-max">
        <Row kinds={full} />
        <Row kinds={full} hidden />
      </div>
    </div>
  );
}
