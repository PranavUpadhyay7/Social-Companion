"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { eventCities } from "@/data/events";
import { useDialog } from "@/lib/useDialog";
import { NO_FILTERS, toggleChoice } from "@/lib/eventFilters";

// A fixed two-column grid with room always kept for the tick, so nothing moves
// or resizes when a choice is switched on or off.
function ChoiceGroup({ label, anyLabel, options, selected, onPick }) {
  const choices = [{ name: anyLabel, value: null }, ...options.map((name) => ({ name, value: name }))];
  return (
    <div role="group" aria-label={label} className="mb-11 last:mb-0">
      <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.2em] text-silver">{label}</p>
      <div className="grid grid-cols-2 gap-2">
        {choices.map(({ name, value }) => {
          const active = value ? selected.includes(value) : !selected.length;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={active}
              onClick={() => onPick(value)}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left font-mono text-[11px] uppercase tracking-[0.1em] transition sm:px-4 ${value ? "" : "col-span-2"} ${
                active ? "border-silver bg-silver text-bg" : "border-line text-muted hover:border-silver/60 hover:text-ink"
              }`}
            >
              {name}
              <Check size={13} aria-hidden="true" className={`shrink-0 ${active && value ? "" : "invisible"}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function FilterDrawer({
  open,
  onClose,
  filters,
  onApply,
  getResultCount,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);

  const dateOptions = ["Today", "Tomorrow", "This Weekend", "This Week"];
  const priceOptions = ["Free", "Paid", "Under ₹2,000", "Under ₹5,000"];

  useEffect(() => {
    if (open) setDraftFilters(filters);
  }, [filters, open]);

  const panelRef = useRef(null);
  useDialog(open, panelRef, onClose);

  const resultCount = getResultCount(draftFilters);

  if (!open) return null;

  const clearFilters = () => {
    setDraftFilters(NO_FILTERS);
    onApply(NO_FILTERS);
  };

  // A choice toggles on and off; the "any" button (value null) empties the group.
  const updateFilter = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value ? toggleChoice(current[key], value) : [] }));
  };

  const applyFilters = () => {
    onApply(draftFilters);
    onClose();
  };

  return (
    <>
      {/* BACKDROP */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-[60] bg-bg/65 backdrop-blur-[3px]"
      />

      {/* DRAWER */}
      <aside ref={panelRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Filters" className="fixed right-0 top-0 z-[70] flex outline-none h-full w-full max-w-[500px] flex-col border-l border-line bg-surface shadow-[-20px_0_80px_rgba(0,0,0,0.7)]">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-line px-5 py-5 sm:px-7 sm:py-6">
          <h2 className="font-mono text-base uppercase tracking-[0.14em] text-ink">
            Filters
          </h2>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="flex size-11 items-center justify-center rounded-md border border-line text-muted transition hover:border-silver/60 hover:text-ink"
          >
            <X size={20} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-5 py-7 sm:px-7 sm:py-8">
          <p className="mb-8 text-[13px] leading-6 text-muted">Pick as many as you like.</p>
          <ChoiceGroup label="City" anyLabel="All Cities" options={eventCities} selected={draftFilters.city} onPick={(value) => updateFilter("city", value)} />
          <ChoiceGroup label="Date" anyLabel="Anytime" options={dateOptions} selected={draftFilters.date} onPick={(value) => updateFilter("date", value)} />
          <ChoiceGroup label="Price" anyLabel="Any Price" options={priceOptions} selected={draftFilters.price} onPick={(value) => updateFilter("price", value)} />
        </div>

        {/* FOOTER */}
        <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-5 sm:px-7 sm:py-6">
          <button
            onClick={clearFilters}
            className="inline-flex min-h-11 items-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition hover:text-ink"
          >
            Clear All
          </button>

          <button
            onClick={applyFilters}
            className="min-h-11 rounded-md border border-silver bg-bg px-5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition hover:bg-surface sm:px-6"
          >
            Show {resultCount} {resultCount === 1 ? "Event" : "Events"}
          </button>
        </div>
      </aside>
    </>
  );
}
