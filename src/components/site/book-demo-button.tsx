import Link from "next/link";
import { LogoMark } from "@/components/logo-mark";

/**
 * The "Book demo" pill for the dark green areas: frosted glass with a white
 * badge holding the Oak Path logo, white text. "sm" is for the top bar.
 */
export function BookDemoButton({ size = "md", className = "" }: { size?: "sm" | "md"; className?: string }) {
  const sm = size === "sm";
  return (
    <Link
      href="/demo"
      className={`inline-flex items-center rounded-full bg-white/12 font-semibold whitespace-nowrap text-white ring-1 ring-white/45 backdrop-blur-md transition-[transform,background-color,box-shadow] duration-200 ease-out hover:-translate-y-px hover:bg-white/20 hover:shadow-[0_14px_28px_-14px_rgba(0,0,0,.6)] active:scale-[0.97] ${
        sm
          ? "h-10 gap-1.5 py-1 pr-3 pl-1 text-[14px] sm:h-11 sm:gap-2 sm:pr-4 sm:text-[15px]"
          : "h-12 gap-2.5 py-1 pr-6 pl-1 text-[15px] sm:h-[60px] sm:gap-3 sm:py-1.5 sm:pr-8 sm:pl-1.5 sm:text-[17px]"
      } ${className}`}
    >
      <span className={`grid shrink-0 place-items-center rounded-full bg-white ${sm ? "size-8 sm:size-9" : "size-10 sm:size-[46px]"}`}>
        <LogoMark size={sm ? 24 : 30} />
      </span>
      Book demo
    </Link>
  );
}
