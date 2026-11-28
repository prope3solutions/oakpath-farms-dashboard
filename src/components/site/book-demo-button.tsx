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
        sm ? "h-11 gap-2 py-1 pr-4 pl-1 text-[15px]" : "h-[60px] gap-3 py-1.5 pr-8 pl-1.5 text-[17px]"
      } ${className}`}
    >
      <span className={`grid shrink-0 place-items-center rounded-full bg-white ${sm ? "size-9" : "size-[46px]"}`}>
        <LogoMark size={sm ? 26 : 34} />
      </span>
      Book demo
    </Link>
  );
}
