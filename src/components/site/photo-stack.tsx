"use client";

import Image, { type StaticImageData } from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

export type StackCard = { photo: StaticImageData; alt: string; line: string; position?: string };

// Where each card sits, front to back: a little further right and more tilted
// each time, so the deck fans out. Offsets are % of the card's own size.
const SLOTS = [
  { x: 0, y: 0, r: -2, s: 1 },
  { x: 10, y: -3, r: 4, s: 0.96 },
  { x: 20, y: -6, r: 9.5, s: 0.92 },
  { x: 30, y: -9, r: 15, s: 0.88 },
];
const slotTransform = (slot: number) => {
  const p = SLOTS[Math.min(slot, SLOTS.length - 1)];
  return `translate(${p.x}%, ${p.y}%) rotate(${p.r}deg) scale(${p.s})`;
};
const LEAVE = "translate(-112%, -8%) rotate(-14deg) scale(1)";

/**
 * Photos stacked like a hand of cards, tilted and spread. Every few seconds the
 * front card swipes away and goes to the back. Click a card (or a dot) to bring
 * it forward. Pauses on hover or focus; never auto-plays for reduced motion.
 */
export function PhotoStack({ cards, intervalMs = 5200 }: { cards: StackCard[]; intervalMs?: number }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [leaving, setLeaving] = useState<number | null>(null);
  const [snap, setSnap] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const next = useCallback(() => {
    if (busy.current) return;
    busy.current = true;
    const front = order[0];
    setLeaving(front);
    timers.current.push(
      window.setTimeout(() => {
        // The card is out of sight: drop it at the back with no travel, then let it fade in.
        setSnap(front);
        setOrder((o) => [...o.slice(1), o[0]]);
        setLeaving(null);
        window.requestAnimationFrame(() =>
          window.requestAnimationFrame(() => {
            setSnap(null);
            busy.current = false;
          }),
        );
      }, 520),
    );
  }, [order]);

  const bringForward = (card: number) => {
    if (busy.current) return;
    setOrder((o) => {
      const k = o.indexOf(card);
      return k <= 0 ? o : [...o.slice(k), ...o.slice(0, k)];
    });
  };

  useEffect(() => {
    if (paused || cards.length < 2) return;
    const id = window.setInterval(() => {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      next();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [paused, cards.length, intervalMs, next]);

  return (
    <div
      className="relative mx-auto w-full max-w-[540px]"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      role="group"
      aria-roledescription="photo stack"
      aria-label="What the platform does"
    >
      <div className="relative aspect-[1/0.98] w-full">
        {cards.map((c, i) => {
          const slot = order.indexOf(i);
          const isLeaving = leaving === i;
          const isSnap = snap === i;
          return (
            <div
              key={c.line}
              className="stack-card absolute bottom-[3%] left-0 aspect-[4/5] w-[64%] cursor-pointer overflow-hidden rounded-[22px] shadow-[0_24px_50px_-22px_rgba(0,0,0,.65)] ring-1 ring-white/25"
              data-leaving={isLeaving}
              data-snap={isSnap}
              style={{ transform: isLeaving ? LEAVE : slotTransform(slot), opacity: isLeaving || isSnap ? 0 : 1, zIndex: 10 - slot }}
              onClick={() => (slot === 0 ? next() : bringForward(i))}
              aria-hidden={slot !== 0}
            >
              <Image
                src={c.photo}
                alt={c.alt}
                placeholder="blur"
                priority={i === 0}
                sizes="(min-width: 1024px) 360px, 70vw"
                className="object-cover"
                style={{ objectPosition: c.position ?? "50% 50%" }}
                fill
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0a2514]/85 via-[#0a2514]/10 to-transparent" />
              <p className="absolute right-4 bottom-4 left-4 font-heading text-[26px] leading-[1.05] font-semibold text-white sm:text-[30px]">{c.line}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex items-center">
        {cards.map((c, i) => (
          <button
            key={c.line}
            type="button"
            onClick={() => bringForward(i)}
            aria-label={`Show: ${c.line}`}
            aria-current={order[0] === i}
            className="grid h-11 w-8 place-items-center first:ml-1"
          >
            <span className={`block h-2 rounded-full bg-white transition-[width,opacity] duration-300 ease-out ${order[0] === i ? "w-6 opacity-100" : "w-2 opacity-45"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
