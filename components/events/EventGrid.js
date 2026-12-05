"use client";

import { Plus, SlidersHorizontal } from "lucide-react";
import { MotionConfig } from "framer-motion";
import EventCard from "./EventCard";

const DATE_CHIPS = ["Today", "This Weekend", "This Week"];

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-10 shrink-0 items-center rounded-md border px-4 font-mono text-[10px] uppercase tracking-[0.14em] transition active:scale-[0.98] ${
        active
          ? "border-silver bg-silver text-bg"
          : "border-line bg-surface text-ink hover:border-silver/60"
      }`}
    >
      {children}
    </button>
  );
}

export default function EventGrid({
  events,
  counts = {},
  authenticated = false,
  dates = [],
  onDate,
  extraFilters = 0,
  onClear,
  onFilterClick,
  onCreateClick,
}) {
  return (
    <section id="upcoming-events" className="mx-auto max-w-[1920px] scroll-mt-24 px-5 pb-20 sm:px-8 sm:pb-28 lg:px-10">
      <div className="sticky top-20 z-30 -mx-5 border-y border-line bg-bg/90 px-5 py-3 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10">
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Filter events"
            className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] max-sm:pr-8 max-sm:[mask-image:linear-gradient(to_right,black_calc(100%-2.5rem),transparent)] [&::-webkit-scrollbar]:hidden"
          >
            <Chip active={!dates.length} onClick={() => onDate?.(null)}>
              Anytime
            </Chip>
            {DATE_CHIPS.map((name) => (
              <Chip key={name} active={dates.includes(name)} onClick={() => onDate?.(name)}>
                {name}
              </Chip>
            ))}
          </div>
          <button
            type="button"
            onClick={onFilterClick}
            aria-label={extraFilters ? `More filters, ${extraFilters} active` : "More filters"}
            className={`relative inline-flex size-10 shrink-0 items-center justify-center gap-2 rounded-md border ${extraFilters ? "border-silver" : "border-line"} bg-surface text-ink transition hover:border-silver/60 active:scale-[0.98] sm:w-auto sm:px-4`}
          >
            <SlidersHorizontal size={15} className="text-silver" />
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] sm:inline">Filters</span>
            {extraFilters > 0 && (
              <span aria-hidden="true" className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-silver font-mono text-[9px] text-bg sm:static sm:size-5">
                {extraFilters}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onCreateClick}
            aria-label="List an event"
            className="inline-flex size-10 shrink-0 items-center justify-center gap-2 rounded-md border border-silver bg-bg text-ink transition hover:bg-surface active:scale-[0.98] sm:w-auto sm:px-4"
          >
            <Plus size={15} />
            <span className="hidden font-mono text-[10px] font-semibold uppercase tracking-[0.14em] sm:inline">List event</span>
          </button>
        </div>
      </div>

      {events.length ? (
        <MotionConfig reducedMotion="user">
        <div className="mt-6 grid gap-5 sm:mt-8 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
          {events.map((event, index) => (
            <EventCard key={event.id} priority={index === 0} event={event} counts={counts[event.id]} authenticated={authenticated} />
          ))}
        </div>
        </MotionConfig>
      ) : (
        <div className="mt-8 flex min-h-64 flex-col items-center justify-center gap-2 rounded-lg border border-line text-center">
          <p className="text-lg font-medium text-ink">No events match these filters</p>
          <p className="text-sm text-muted">Try a different date or widen your filters.</p>
          {onClear && (
            <button type="button" onClick={onClear} className="mt-3 min-h-11 rounded-md border border-silver px-5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:bg-surface">
              Clear filters
            </button>
          )}
        </div>
      )}
    </section>
  );
}
