"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Endless from "@/components/ui/Endless";

// 12 dark nightlife photos from Unsplash (free under the Unsplash License),
// party-themed, near-monochrome with a hint of colour, cropped to 3:4, stored in public/endless.
const images = Array.from(
  { length: 12 },
  (_, index) => `/endless/tint-${String(index + 1).padStart(2, "0")}.webp`,
);

export default function EventsCorridor() {
  return (
    <Endless images={images} aria-labelledby="corridor-title">
      <div
        id="corridor-title"
        className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-5"
      >
        {/* Soft dark halo so the text stays readable over passing photos. */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 -z-10 h-[220%] w-[200%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,rgba(5,6,8,0.92)_0%,rgba(5,6,8,0.75)_40%,transparent_70%)]"
        />
        <p className="whitespace-nowrap text-xl font-medium tracking-[0.06em] text-ink [text-shadow:0_2px_18px_rgba(0,0,0,0.9)] sm:text-3xl md:text-4xl xl:text-5xl">
          Every night has a door.
        </p>
        <Link
          href="/events"
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-silver bg-bg px-7 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-surface"
        >
          Browse events <ArrowRight size={15} />
        </Link>
      </div>
    </Endless>
  );
}
