"use client";

// The "+" tray beside the message box (share a party, set a meeting point,
// send a sticker) and the cards those messages show as in the chat.

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, ExternalLink, MapPin, Smile, X } from "lucide-react";
import { dateParts } from "@/lib/chatNight.mjs";
import { mapsLink } from "@/lib/chatAttachments.mjs";
import { STICKERS, stickerById, stickerSrc } from "@/lib/stickers.mjs";

const PLACES = ["Main entrance", "At the bar", "Outside the venue", "Coat check"];

function DateBlock({ label, size = "md" }) {
  const { weekday, day } = dateParts(label);
  const box = size === "sm" ? "h-11 w-10" : "h-12 w-11";
  return (
    <span aria-hidden="true" className={`flex ${box} shrink-0 flex-col items-center justify-center rounded-lg border border-line bg-bg leading-none`}>
      <span className="text-[10px] font-medium text-muted">{weekday}</span>
      <span className="mt-1 text-base font-semibold tabular-nums text-ink">{day}</span>
    </span>
  );
}

const nightLine = (night) => [night.time, night.venue].filter(Boolean).join(" at ");

export function AttachmentTray({ view, onView, nights, onSend, sending }) {
  const [place, setPlace] = useState("");
  const [time, setTime] = useState("");
  const [nightId, setNightId] = useState(nights[0]?.eventId ?? null);
  const placeInput = useRef(null);

  useEffect(() => {
    if (view === "meet") placeInput.current?.focus();
  }, [view]);

  const titles = { party: "Share a party", meet: "Meeting point", sticker: "Stickers" };

  if (view === "menu") {
    const options = [
      ["party", CalendarDays, "Share a party", "One of your nights"],
      ["meet", MapPin, "Meeting point", "Where to find each other"],
      ["sticker", Smile, "Sticker", "Say it quicker"],
    ];
    return (
      <div role="menu" aria-label="Add to message" className="mb-3 grid grid-cols-3 gap-2 rounded-2xl border border-line bg-surface p-2">
        {options.map(([id, Icon, label, hint]) => (
          <button key={id} type="button" role="menuitem" onClick={() => onView(id)} className="flex flex-col items-center gap-2 rounded-xl px-2 py-3 text-center transition hover:bg-line/50 active:scale-[0.98]">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-wine/15 text-ink"><Icon size={18} aria-hidden="true" /></span>
            <span className="text-[13px] font-semibold text-ink">{label}</span>
            <span className="hidden text-[11px] leading-4 text-muted sm:block">{hint}</span>
          </button>
        ))}
      </div>
    );
  }

  const submitMeet = (event) => {
    event.preventDefault();
    if (place.trim().length < 2 || sending) return;
    onSend({ kind: "meet", place: place.trim(), time, eventId: nightId });
  };

  return (
    <section aria-label={titles[view]} className="mb-3 max-h-[min(55vh,440px)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-surface">
      <header className="sticky top-0 z-10 flex items-center gap-1 border-b border-line bg-surface px-2 py-1.5">
        <button type="button" onClick={() => onView("menu")} aria-label="Back" className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-line hover:text-ink"><ArrowLeft size={16} /></button>
        <h3 className="flex-1 text-sm font-semibold text-ink">{titles[view]}</h3>
        <button type="button" onClick={() => onView(null)} aria-label="Close" className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition hover:bg-line hover:text-ink"><X size={16} /></button>
      </header>

      {view === "party" && (
        nights.length ? (
          <ul className="p-1.5">
            {nights.map((night) => (
              <li key={night.eventId}>
                <button type="button" disabled={sending} onClick={() => onSend({ kind: "party", eventId: night.eventId })} className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-line/50 active:scale-[0.99] disabled:opacity-60">
                  <DateBlock label={night.dateLabel} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{night.name}</span>
                    <span className="block truncate text-xs text-muted">{nightLine(night)}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-silver">Share</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-4 py-6 text-center text-[13px] leading-5 text-muted">No parties on your plans yet. Mark one as going or interested on Events to share it here.</p>
        )
      )}

      {view === "meet" && (
        <form onSubmit={submitMeet} className="space-y-3 p-3">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-ink">Where</span>
            <input ref={placeInput} value={place} onChange={(event) => setPlace(event.target.value)} maxLength={80} placeholder="Main entrance" autoComplete="off" className="w-full rounded-xl border border-line bg-bg px-3.5 py-2.5 text-base text-ink outline-none transition placeholder:text-muted focus:border-silver/70 md:text-sm" />
          </label>
          <div className="flex flex-wrap gap-1.5" aria-label="Suggestions">
            {PLACES.map((item) => (
              <button key={item} type="button" onClick={() => setPlace(item)} aria-pressed={place === item} className={`rounded-full border px-3 py-1.5 text-xs transition active:scale-[0.98] ${place === item ? "border-silver text-ink" : "border-line text-muted hover:border-silver hover:text-ink"}`}>{item}</button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-ink">Time <span className="font-normal text-muted">(optional)</span></span>
              <input type="time" value={time} onChange={(event) => setTime(event.target.value)} className="h-11 rounded-xl border border-line bg-bg px-3 text-base text-ink outline-none [color-scheme:dark] focus:border-silver/70 md:text-sm" />
            </label>
            {nights.length > 0 && (
              <fieldset className="min-w-0 sm:flex-1">
                <legend className="mb-1.5 text-xs font-semibold text-ink">For</legend>
                <div className="flex flex-wrap gap-1.5">
                  {[...nights.slice(0, 3).map((night) => [night.eventId, night.name]), [null, "No party"]].map(([id, label]) => (
                    <button key={String(id)} type="button" onClick={() => setNightId(id)} aria-pressed={nightId === id} className={`h-10 rounded-xl border px-3 text-xs transition active:scale-[0.98] ${nightId === id ? "border-silver bg-bg text-ink" : "border-line text-muted hover:border-silver hover:text-ink"}`}>{label}</button>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
          <button type="submit" disabled={place.trim().length < 2 || sending} className="h-11 w-full rounded-full bg-silver text-sm font-semibold text-bg transition hover:bg-white active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-muted">Send meeting point</button>
        </form>
      )}

      {view === "sticker" && (
        <div className="grid grid-cols-4 gap-1 p-2 sm:grid-cols-8">
          {STICKERS.map((sticker) => (
            <button key={sticker.id} type="button" disabled={sending} onClick={() => onSend({ kind: "sticker", sticker: sticker.id })} aria-label={`Send sticker: ${sticker.label}`} className="mx-auto flex aspect-square w-full max-w-24 items-center justify-center rounded-xl p-1.5 transition hover:bg-line/50 active:scale-95 disabled:opacity-60">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={stickerSrc(sticker.id)} alt="" className="h-full w-full object-contain" draggable={false} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

// A party, meeting point or sticker in the chat. Text messages stay bubbles.
export function MessageCard({ message, nights, onOpenParty }) {
  const data = message.data || {};

  if (message.kind === "sticker") {
    const sticker = stickerById(data.sticker);
    if (!sticker) return <p className="text-xs text-muted">{message.text}</p>;
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={stickerSrc(sticker.id)} alt={`Sticker: ${sticker.label}`} className="h-32 w-32 object-contain" draggable={false} />;
  }

  if (message.kind === "party") {
    const onMyPlans = nights.some((night) => night.eventId === data.eventId);
    const past = data.dateISO && data.dateISO < new Date().toISOString().slice(0, 10);
    return (
      <div className="w-[264px] overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-center gap-3 p-3">
          <DateBlock label={data.dateLabel} />
          <div className="min-w-0">
            <p className="text-[11px] text-muted">{message.from === "me" ? "You shared a party" : "Shared a party"}</p>
            <p className="truncate text-sm font-semibold text-ink">{data.name}</p>
            <p className="truncate text-xs text-muted">{nightLine(data)}</p>
          </div>
        </div>
        {past ? (
          <p className="border-t border-line px-3 py-2.5 text-xs text-muted">This night has passed</p>
        ) : onMyPlans ? (
          <button type="button" onClick={() => onOpenParty(data.eventId)} className="w-full border-t border-line px-3 py-2.5 text-left text-xs font-semibold text-silver transition hover:bg-line/40 hover:text-ink">See who&apos;s going</button>
        ) : (
          <p className="border-t border-line px-3 py-2.5 text-xs text-muted">Not on your plans yet</p>
        )}
      </div>
    );
  }

  if (message.kind === "meet") {
    return (
      <div className="w-[264px] overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="flex items-start gap-3 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-wine/15 text-ink"><MapPin size={18} aria-hidden="true" /></span>
          <div className="min-w-0">
            <p className="text-[11px] text-muted">Meet at</p>
            <p className="break-words text-sm font-semibold text-ink">{data.place}</p>
            {(data.time || data.night) && (
              <p className="mt-0.5 truncate text-xs text-muted">{[data.time, data.night?.name].filter(Boolean).join(", ")}</p>
            )}
          </div>
        </div>
        <a href={mapsLink(data)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 border-t border-line px-3 py-2.5 text-xs font-semibold text-silver transition hover:bg-line/40 hover:text-ink">
          Open in Maps <ExternalLink size={12} aria-hidden="true" />
        </a>
      </div>
    );
  }

  return null;
}
