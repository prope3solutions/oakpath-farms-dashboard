"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";

export type Slide = { photo: StaticImageData; alt: string; line: string; position?: string };

/**
 * A slideshow of photos, each with one bold line about what the platform does.
 * Slides cross-fade; the line rises in. It pauses when the pointer or keyboard
 * is on it, never auto-plays for people who ask for less motion, and has
 * buttons to pick a slide.
 */
export function HeroSlides({ slides, intervalMs = 5200 }: { slides: Slide[]; intervalMs?: number }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || slides.length < 2) return;
    const id = window.setInterval(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      setCurrent((c) => (c + 1) % slides.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, slides.length, intervalMs]);

  return (
    <div
      className="group relative aspect-[4/5] overflow-hidden rounded-[28px] ring-1 ring-white/10 sm:aspect-[5/6]"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="group"
      aria-roledescription="slideshow"
      aria-label="What the platform does"
    >
      {slides.map((s, i) => {
        const on = i === current;
        return (
          <div key={s.line} className={`absolute inset-0 transition-opacity duration-[900ms] ease-out ${on ? "opacity-100" : "opacity-0"}`} aria-hidden={!on}>
            <Image
              src={s.photo}
              alt={s.alt}
              placeholder="blur"
              priority={i === 0}
              sizes="(min-width: 1024px) 520px, 100vw"
              className={`object-cover transition-transform duration-[6000ms] ease-out ${on ? "scale-[1.04]" : "scale-100"}`}
              style={{ objectPosition: s.position ?? "50% 50%" }}
              fill
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a2514]/85 via-[#0a2514]/20 to-transparent" />
            <p
              className={`absolute right-6 bottom-16 left-6 font-heading text-[34px] leading-[1.05] font-semibold text-white transition-[opacity,transform] duration-700 ease-out sm:text-[40px] ${on ? "translate-y-0 opacity-100 delay-300" : "translate-y-3 opacity-0"}`}
            >
              {s.line}
            </p>
          </div>
        );
      })}

      <div className="absolute right-3 bottom-3 left-3 flex items-center justify-start">
        {slides.map((s, i) => (
          <button
            key={s.line}
            type="button"
            onClick={() => setCurrent(i)}
            aria-label={`Show: ${s.line}`}
            aria-current={i === current}
            // 44px tap area around a small dot.
            className="grid h-11 w-8 place-items-center first:ml-1"
          >
            <span className={`block h-2 rounded-full bg-white transition-[width,opacity] duration-300 ease-out ${i === current ? "w-6 opacity-100" : "w-2 opacity-45"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
