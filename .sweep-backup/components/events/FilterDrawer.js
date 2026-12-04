"use client";

import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { eventCities } from "@/data/events";

export default function FilterDrawer({
  open,
  onClose,
  filters,
  onApply,
  getResultCount,
}) {
  const [draftFilters, setDraftFilters] = useState(filters);

  const dateOptions = [
    "Anytime",
    "Today",
    "Tomorrow",
    "This Weekend",
    "This Week",
  ];

  const priceOptions = [
    "Any Price",
    "Free",
    "Paid",
    "Under ₹2,000",
    "Under ₹5,000",
  ];
  const cityOptions = ["All Cities", ...eventCities];

  useEffect(() => {
    if (open) setDraftFilters(filters);
  }, [filters, open]);

  const resultCount = getResultCount(draftFilters);

  if (!open) return null;

  const clearFilters = () => {
    const cleared = { city: "All Cities", date: "Anytime", price: "Any Price", distance: 50 };
    setDraftFilters(cleared);
    onApply(cleared);
  };

  const updateFilter = (key, value) => {
    setDraftFilters((current) => ({ ...current, [key]: value }));
  };

  const applyFilters = () => {
    onApply(draftFilters);
    onClose();
  };

  return (
    <>
      {/* BACKDROP */}
      <div
        onClick={onClose}
        className="fixed inset-0 z-40 bg-bg/65 backdrop-blur-[3px]"
      />

      {/* DRAWER */}
      <aside className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[500px] flex-col border-l border-line bg-surface shadow-[-20px_0_80px_rgba(0,0,0,0.7)]">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-line px-5 py-5 sm:px-7 sm:py-6">
          <h2 className="font-mono text-base uppercase tracking-[0.14em] text-ink">
            Filters
          </h2>

          <button
            onClick={onClose}
            className="text-muted transition hover:text-ink"
          >
            <X size={23} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-5 py-7 sm:px-7 sm:py-8">
          <div>
            <p className="mb-4 text-sm font-semibold text-ink">City</p>
            <div className="grid grid-cols-2 gap-2">
              {cityOptions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => updateFilter("city", item)}
                  className={`min-h-11 border px-3 py-2.5 text-left font-mono text-[10px] uppercase tracking-[0.1em] transition ${
                    draftFilters.city === item
                      ? "border-silver bg-silver text-bg"
                      : "border-line text-muted hover:border-silver hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* DATE */}
          <div className="mt-11">
            <p className="mb-4 text-sm font-semibold text-ink">Date</p>

            <div className="flex flex-wrap gap-2">
              {dateOptions.map((item) => (
                <button
                  key={item}
                  onClick={() => updateFilter("date", item)}
                  className={`border px-4 py-3 font-mono text-xs uppercase tracking-wide transition ${
                    draftFilters.date === item
                      ? "border-silver bg-silver text-bg"
                      : "border-line text-muted hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* PRICE */}
          <div className="mt-11">
            <p className="mb-4 text-sm font-semibold text-ink">Price</p>

            <div className="flex flex-wrap gap-2">
              {priceOptions.map((item) => (
                <button
                  key={item}
                  onClick={() => updateFilter("price", item)}
                  className={`border px-4 py-3 font-mono text-xs uppercase tracking-wide transition ${
                    draftFilters.price === item
                      ? "border-silver bg-silver text-bg"
                      : "border-line text-muted hover:text-ink"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* DISTANCE */}
          <div className="mt-11">
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Distance</p>

              <span className="text-sm font-semibold text-silver">
                {draftFilters.distance} km
              </span>
            </div>

            <input
              type="range"
              min="1"
              max="50"
              value={draftFilters.distance}
              onChange={(event) => updateFilter("distance", event.target.value)}
              className="h-1 w-full cursor-pointer appearance-none rounded-full bg-silver accent-silver"
            />
          </div>
        </div>

        {/* FOOTER */}
        <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-5 sm:px-7 sm:py-6">
          <button
            onClick={clearFilters}
            className="font-mono text-xs uppercase tracking-wider text-muted transition hover:text-ink"
          >
            Clear All
          </button>

          <button
            onClick={applyFilters}
            className="border border-line bg-surface px-4 py-3 font-mono text-[10px] font-black uppercase tracking-widest text-ink transition hover:border-silver btn-sweep sm:px-6 sm:text-xs"
          >
            Show {resultCount} {resultCount === 1 ? "Event" : "Events"}
          </button>
        </div>
      </aside>
    </>
  );
}
