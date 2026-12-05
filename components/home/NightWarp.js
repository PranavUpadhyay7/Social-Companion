"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import WarpCarousel from "@/components/ui/WarpCarousel";

// What the clubbers page actually does, no invented numbers. Each mesh is a short
// list of colours that the component spreads top to bottom, tuned to the theme.
const cards = [
  {
    title: "Browse people\ngoing out",
    value: "Swipe",
    unit: "01",
    footer: "Swipe on who you'd like\nto meet.",
    detail: "none",
    numeral: ["#ffffff", "#b8c4d6"],
    accent: "#d5deec",
    glow: "#b8c4d6",
    mesh: ["#9aa7ba", "#6b778a", "#2c3440", "#12161c", "#0a0c0f", "#1d242e", "#3b4656"],
  },
  {
    title: "Mutual\ninterest",
    value: "Match",
    unit: "02",
    footer: "When the interest is mutual,\nyou match.",
    detail: "none",
    numeral: ["#fff4f5", "#ff9aaa"],
    accent: "#ff8a9b",
    glow: "#c2384f",
    mesh: ["#c2384f", "#8e2a3d", "#4a1420", "#1c0a10", "#0c0709", "#2a0f18", "#6a1f30"],
  },
  {
    title: "Say hi\nfirst",
    value: "Chat",
    unit: "03",
    footer: "Matches open a chat, so you can\nsay hi before the night.",
    detail: "none",
    numeral: ["#eceff3", "#8c96a3"],
    accent: "#b8c4d6",
    glow: "#8c96a3",
    mesh: ["#3a4352", "#1d242e", "#0f1318", "#0a0c0f", "#161b22", "#2a3340", "#4a566a"],
  },
  {
    title: "Small groups\nper event",
    value: "Crew",
    unit: "04",
    footer: "Join a small group built around\none event and arrive together.",
    detail: "none",
    numeral: ["#ffffff", "#e6a3af"],
    accent: "#e6a3af",
    glow: "#a92e43",
    mesh: ["#5a1a28", "#2a0f18", "#0c0709", "#10151b", "#2c3440", "#6b778a", "#9aa7ba"],
  },
  {
    title: "Pass in hand,\nstraight through",
    value: "Go",
    unit: "05",
    footer: "Show your digital pass at the\ndoor and walk in together.",
    detail: "none",
    numeral: ["#ffffff", "#ffb3bf"],
    accent: "#ff8a9b",
    glow: "#8e2a3d",
    mesh: ["#8e2a3d", "#4a1420", "#1c0a10", "#0c0709", "#12161c", "#3b4656", "#9aa7ba"],
  },
];

const FALLBACK_FONT = '"Helvetica Neue", Arial, sans-serif';

export default function NightWarp() {
  // The canvas can't read CSS variables, so hand it the page's real font stack.
  const [font, setFont] = useState(FALLBACK_FONT);
  useEffect(() => {
    setFont(getComputedStyle(document.body).fontFamily || FALLBACK_FONT);
  }, []);

  return (
    <section className="py-16 lg:py-28">
      <h2 className="mx-auto max-w-[18ch] px-5 text-center text-4xl font-medium leading-[0.95] tracking-[-0.045em] text-ink [text-wrap:balance] sm:text-6xl">
        Meet your crew before the door.
      </h2>

      {/* Large screens: the 3D carousel. Its text is too small to read below 1280px. */}
      <div className="mt-10 hidden w-full border-y border-line xl:block">
        <WarpCarousel
          cards={cards}
          background="#0a0c0f"
          ariaLabel="What you can do on the clubbers page"
          font={font}
          style={{ height: "auto", minHeight: 240, aspectRatio: "5 / 2" }}
        />
      </div>

      {/* Phones, tablets and small laptops: the same five steps as swipeable cards. */}
      <ol className="mt-8 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 sm:scroll-px-8 sm:px-8 xl:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {cards.map((card) => (
          <li
            key={card.title}
            className="w-[78%] max-w-[300px] shrink-0 snap-start rounded-[18px] border border-line border-t-2 bg-surface p-5 sm:w-[44%] lg:w-[30%]"
            style={{ borderTopColor: card.glow }}
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-silver">{card.unit}</p>
            <p className="mt-6 text-4xl font-medium leading-none tracking-[-0.045em] text-ink">{card.value}</p>
            <p className="mt-4 text-sm font-medium text-ink">{card.title.replace("\n", " ")}</p>
            <p className="mt-1 text-sm leading-6 text-muted">{card.footer.replace("\n", " ")}</p>
          </li>
        ))}
      </ol>

      <div className="mt-8 flex justify-center px-5 xl:mt-10">
        <Link
          href="/clubbers"
          className="inline-flex min-h-12 items-center gap-2 rounded-full border border-silver bg-bg px-7 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-surface"
        >
          Meet clubbers <ArrowRight size={15} />
        </Link>
      </div>
    </section>
  );
}
