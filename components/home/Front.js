"use client";

import React from "react";
import { GlowButton } from "@/components/ui/GlowButton";

const destinations = [
  {
    title: "Events",
    href: "/events",
    description:
      "Discover upcoming parties, club nights and exclusive events near you.",
  },
  {
    title: "Clubbers",
    href: "/clubbers",
    description:
      "Meet people who share your vibe and build your nightlife network.",
  },
  {
    title: "Groups",
    href: "/groups",
    description:
      "Join existing groups or create your own crew for unforgettable nights.",
  },
];

const Front = () => {
  return (
    <div>
      {/* Heading */}
      <div className="w-full flex justify-center px-4 pt-10 md:pt-20 lg:pt-[120px] pb-6 md:pb-12 lg:pb-16">
        <h1 className="text-ink scale-y-[1.2] text-[clamp(2.4rem,7vw,7.5rem)] leading-[0.85] font-bold text-center font-stretch-expanded">
          DISCOVER YOUR
          <br />
          NIGHTLIFE CREW
        </h1>
      </div>

      {/* Subtitle */}
      <div className="px-4 text-[clamp(16px,1.5vw,22px)]">
        <h2 className="text-muted text-center text-wrap">
          Join epic parties, connect with clubbers, and match with groups around
          you.
        </h2>
      </div>

      {/* Buttons */}
      <div className="mx-auto grid w-[min(1120px,calc(100%-2rem))] grid-cols-1 gap-8 py-12 md:grid-cols-3 md:gap-6 md:py-20">
        {destinations.map((destination) => (
          <div
            key={destination.href}
            className="flex flex-col md:min-h-[190px] items-start px-2 py-3 text-left sm:px-4"
          >
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
              Explore
            </span>
            <p className="mb-6 mt-4 max-w-[280px] md:mb-7 md:mt-5 text-sm leading-6 text-muted">
              {destination.description}
            </p>
            <GlowButton
              href={destination.href}
              trigger="hover"
              className="mt-auto w-full py-5 font-mono text-xs font-semibold uppercase tracking-[0.15em]"
              aria-label={`Explore ${destination.title}`}
            >
              {destination.title}
            </GlowButton>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Front;
