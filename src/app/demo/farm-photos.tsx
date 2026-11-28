"use client";

import Image, { type StaticImageData } from "next/image";
import { useEffect, useState } from "react";
import eggs from "@/assets/landing/eggs.jpg";
import cattle from "@/assets/landing/farmer-tomatoes.jpg";
import okra from "@/assets/landing/okra-market.jpg";
import pepper from "@/assets/landing/pepper-farmer.jpg";
import rice from "@/assets/landing/rice-field.jpg";
import tomatoes from "@/assets/landing/tomato-harvest.jpg";

const PHOTOS: { src: StaticImageData; alt: string }[] = [
  { src: tomatoes, alt: "Farmers with baskets of harvested tomatoes" },
  { src: eggs, alt: "Fresh eggs from a poultry farm" },
  { src: rice, alt: "A farmer working in a rice field" },
  { src: cattle, alt: "A farmer in a field with cattle" },
  { src: pepper, alt: "A farmer harvesting peppers" },
  { src: okra, alt: "Fresh okra at a market stall" },
];

/** Cross-fades through photos of different kinds of farms. */
export function FarmPhotos({ className, sizes }: { className?: string; sizes: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % PHOTOS.length), 3500);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {PHOTOS.map((p, n) => (
        <Image
          key={p.alt}
          src={p.src}
          alt={n === i ? p.alt : ""}
          aria-hidden={n !== i}
          placeholder="blur"
          sizes={sizes}
          priority={n === 0}
          fill
          className={`object-cover transition-opacity duration-1000 ${n === i ? "opacity-100" : "opacity-0"}`}
        />
      ))}
    </div>
  );
}
