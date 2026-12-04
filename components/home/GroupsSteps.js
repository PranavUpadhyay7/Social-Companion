import Link from "next/link";
import { ArrowRight } from "lucide-react";

// What the groups page actually does, in plain words. No invented numbers.
const steps = [
  {
    title: "Find your people",
    text: "Crews built around the events you're already going to. Filter by vibe and city.",
  },
  {
    title: "Grab a spot",
    text: "Join a crew that still has spots left.",
  },
  {
    title: "Plan it in the chat",
    text: "Every event has a chat. Sort where to meet before the night starts.",
  },
  {
    title: "Get on the list",
    text: "Request your spot on an event's guest list.",
  },
  {
    title: "Can't find yours? Start it.",
    text: "Make a group for the event you want and let people join.",
  },
];

export default function GroupsSteps() {
  return (
    <section
      aria-labelledby="groups-title"
      className="mx-auto grid max-w-[1200px] gap-10 px-5 py-16 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-20 lg:py-28"
    >
      <div className="lg:sticky lg:top-28 lg:self-start">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">Groups</p>
        <h2
          id="groups-title"
          className="mt-5 max-w-[16ch] text-4xl font-medium leading-[0.95] tracking-[-0.045em] text-ink [text-wrap:balance] sm:text-6xl"
        >
          Never walk in alone.
        </h2>
        <p className="mt-6 max-w-[44ch] text-base leading-8 text-muted">
          Find a crew for the night, plan it in the chat, and arrive as a group.
        </p>
        <Link
          href="/groups"
          className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full border border-silver bg-bg px-7 font-mono text-xs font-semibold uppercase tracking-[0.15em] text-ink transition hover:bg-surface"
        >
          Find your crew <ArrowRight size={15} />
        </Link>
      </div>

      <ol className="border-t border-line">
        {steps.map((step, index) => (
          <li key={step.title} className="grid grid-cols-[3rem_1fr] gap-4 border-b border-line py-6 sm:grid-cols-[4rem_1fr] sm:py-7">
            <span className="font-mono text-sm tracking-[0.1em] text-silver">
              {String(index + 1).padStart(2, "0")}
            </span>
            <div>
              <h3 className="text-xl font-medium tracking-[-0.02em] text-ink sm:text-2xl">{step.title}</h3>
              <p className="mt-2 max-w-[52ch] text-sm leading-7 text-muted sm:text-base">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
