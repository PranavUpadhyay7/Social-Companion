"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronIcon } from "./icons";
import { thumbOf } from "@/lib/thumb";

export const TAB_LABELS = { same: "Same party", interests: "Interests", city: "City" };

export function Flyer({ src }) {
  return (
    <span className="cl-flyer">
      <Image src={thumbOf(src)} alt="" fill sizes="44px" unoptimized={src.startsWith("/api/")} />
    </span>
  );
}

// The selected night, as a small marker (flyer, name, status, date, venue):
// context for the people below, not the headline. Pressing it lists my other
// upcoming nights.
function EventChip({ events, selected, onSelect }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => !wrap.current?.contains(event.target) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  const close = (event) => {
    if (event.key !== "Escape" || !open) return;
    event.stopPropagation();
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div className="cl-chipwrap" ref={wrap} onKeyDown={close}>
      <div className="cl-chip" data-switch={events.length > 1}>
        {selected.image && <Flyer src={selected.image} />}
        <div className="cl-chiptext">
          <h1>
            <span className="cl-chipname">{selected.name}</span>
            {events.length > 1 && <ChevronIcon way="down" className="cl-chipchevron" data-open={open} />}
          </h1>
          <div className="cl-chipmeta">
            <span className={selected.status === "going" ? "cl-badge" : "cl-badge-quiet"}>{selected.status === "going" ? "Going" : "Interested"}</span>
            <span className="cl-num">{selected.dateLabel} / {selected.time}</span>
            <span className="cl-venue cl-venue-full">{selected.venue}</span>
            <span className="cl-venue cl-venue-short">{selected.venueShort}</span>
          </div>
        </div>
        {events.length > 1 && (
          <button ref={trigger} type="button" className="cl-chipbutton" aria-expanded={open} aria-label={`Switch party. Showing ${selected.name}`} onClick={() => setOpen((value) => !value)} />
        )}
      </div>
      {open && (
        <div className="cl-menu">
          {events.map((event) => (
            <button
              key={event.id}
              type="button"
              aria-current={event.id === selected.id ? "true" : undefined}
              onClick={() => {
                setOpen(false);
                trigger.current?.focus();
                if (event.id !== selected.id) onSelect(event.id);
              }}
            >
              <span>
                {event.name}
                <span className="cl-num block text-xs text-muted">{event.dateLabel} · {event.time}</span>
              </span>
              <span className={event.status === "going" ? "cl-badge" : "cl-badge-quiet"}>{event.status === "going" ? "Going" : "Interested"}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function EventHeader({ events, selected, onSelect, tab, counts, onTab, loading, viewSwitch }) {
  // Left and right arrows move between tabs, as tab lists do.
  const moveTab = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    event.stopPropagation();
    const ids = Object.keys(TAB_LABELS);
    const next = ids[(ids.indexOf(tab) + (event.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length];
    onTab(next);
    event.currentTarget.querySelector(`[data-tab="${next}"]`)?.focus();
  };

  return (
    <header className="cl-header">
      <div className="cl-headrow">
        {selected ? (
          <EventChip events={events} selected={selected} onSelect={onSelect} />
        ) : loading ? (
          <span className="cl-pulse h-[59px] w-full rounded-[4px] bg-surface md:w-72" />
        ) : (
          <h1 className="text-2xl font-medium tracking-[-0.03em]">Clubbers</h1>
        )}
        {viewSwitch}
      </div>
      {loading ? (
        <div aria-hidden="true" className="cl-tabs">
          <span className="cl-pulse h-[34px] w-[130px] flex-1 rounded-full bg-line md:flex-none" />
          <span className="cl-pulse h-[34px] w-[108px] flex-1 rounded-full bg-tab-hover md:flex-none" />
          <span className="cl-pulse h-[34px] w-[80px] flex-1 rounded-full bg-tab-hover md:flex-none" />
        </div>
      ) : selected ? (
        <div role="tablist" aria-label="Who to show" className="cl-tabs" onKeyDown={moveTab}>
          {Object.entries(TAB_LABELS).map(([id, label]) => (
            <button key={id} type="button" role="tab" data-tab={id} className="cl-tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => onTab(id)}>
              {label} <span className="cl-num">{counts[id]}</span>
            </button>
          ))}
        </div>
      ) : null}
    </header>
  );
}
