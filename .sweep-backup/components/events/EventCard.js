"use client";

import { useState } from "react";
import Image from "next/image";
import { AtSign, CheckCircle2, Heart, UserRound, X } from "lucide-react";
import { useEventActivity } from "@/components/social/EventActivityProvider";
import ReportDialog from "./ReportDialog";

export default function EventCard({ event }) {
  const [openList, setOpenList] = useState(null);
  const [people, setPeople] = useState({ interested: [], going: [] });
  const [peopleLoading, setPeopleLoading] = useState(false);
  const { activity, setEventStatus, pendingEventId, error } = useEventActivity();
  const userStatus = activity[event.id];
  const saving = pendingEventId === event.id;
  const interested = people.interested;
  const going = people.going;
  const visiblePeople = openList === "going" ? going : interested;

  const openAttendees = async (status) => {
    setOpenList((current) => (current === status ? null : status));
    if (openList === status) return;
    setPeopleLoading(true);
    try {
      const response = await fetch(`/api/events/${event.id}/attendees`, { cache: "no-store" });
      if (response.status === 401) return;
      const payload = await response.json();
      if (response.ok) setPeople({ interested: payload.interested || [], going: payload.going || [] });
    } finally {
      setPeopleLoading(false);
    }
  };

  return (
    <article className="group relative aspect-[1.35/1] min-h-[250px] overflow-hidden border border-line bg-surface sm:aspect-[1.2/1] lg:aspect-[1.42/1]">
      <Image
        src={event.image}
        alt=""
        fill
        sizes="(min-width: 1280px) 32vw, (min-width: 640px) 50vw, 100vw"
        className="object-cover transition duration-700 ease-out group-hover:scale-[1.035]"
        unoptimized={event.image.startsWith("/api/events/media/")}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/5 to-transparent" />
      {event.promoter && (
        <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 bg-gradient-to-b from-bg/85 to-transparent px-5 pb-8 pt-4 text-[10px] text-ink sm:px-6">
          <a href={event.promoter.instagram} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1.5 truncate transition hover:text-silver">
            <AtSign size={13} className="shrink-0" />
            <span className="truncate">{event.promoter.displayName}</span>
          </a>
          <span className="shrink-0">{event.promoter.completedEventCount} hosted · {Number(event.promoter.totalAttendees || 0).toLocaleString("en-IN")} attended</span>
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <div className="min-w-0 font-mono uppercase">
          <p className="text-[11px] tracking-[0.16em] text-ink">
            {event.date} · {event.city || "Mumbai"}
          </p>
          <h3 className="mt-2 truncate text-lg tracking-[0.16em] text-ink sm:text-xl">
            {event.shortTitle || event.title}
          </h3>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => openAttendees("interested")}
            aria-expanded={openList === "interested"}
            className={`flex h-10 items-center justify-center gap-2 border px-3 font-mono text-[9px] uppercase tracking-[0.12em] transition active:scale-[0.98] sm:text-[10px] ${
              openList === "interested"
                ? "border-silver bg-surface text-ink"
                : "border-line bg-surface text-ink hover:border-silver btn-sweep"
            }`}
          >
            <Heart size={13} fill={userStatus === "interested" ? "currentColor" : "none"} />
            Interested · {interested.length + (userStatus === "interested" ? 1 : 0)}
          </button>
          <button
            type="button"
            onClick={() => openAttendees("going")}
            aria-expanded={openList === "going"}
            className={`flex h-10 items-center justify-center gap-2 border px-3 font-mono text-[9px] uppercase tracking-[0.12em] transition active:scale-[0.98] sm:text-[10px] ${
              userStatus === "going"
                ? "border-wine bg-wine text-on-wine hover:border-wine-hover hover:bg-wine-hover"
                : openList === "going"
                  ? "border-silver bg-surface text-ink"
                  : "border-line bg-surface text-ink hover:border-silver btn-sweep"
            }`}
          >
            <CheckCircle2 size={13} />
            Going · {going.length + (userStatus === "going" ? 1 : 0)}
          </button>
        </div>
        {(event.uploaded || event.venueConfirmed) && <div className="mt-3 flex items-center justify-between gap-3 text-[10px]"><span className={event.venueConfirmed ? "text-silver" : "text-muted"}>{event.venueConfirmed ? "Venue Confirmed" : "Venue confirmation pending"}</span><ReportDialog event={event} /></div>}
      </div>

      {openList && (
        <div className="absolute inset-0 z-20 flex flex-col bg-surface/98 p-5 text-ink sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-silver">
                {openList === "going" ? "Paid attendees" : "People interested"}
              </p>
              <h4 className="mt-2 text-xl font-semibold tracking-[-0.03em]">
                {event.shortTitle || event.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setOpenList(null)}
              aria-label="Close attendee list"
              className="flex h-9 w-9 shrink-0 items-center justify-center border border-line text-ink transition hover:border-silver hover:text-ink active:scale-95"
            >
              <X size={16} />
            </button>
          </div>

          <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
            {peopleLoading ? (
              <p className="py-8 text-sm text-muted">Loading people…</p>
            ) : visiblePeople.length ? (
              <div className="space-y-2">
                {visiblePeople.map((person) => (
                  <div
                    key={person.id}
                    className="flex items-center gap-3 bg-surface p-2.5"
                  >
                    <Image
                      src={person.image}
                      alt=""
                      width={36}
                      height={36}
                      className="h-9 w-9 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{person.name}, {person.age}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">{person.music.slice(0, 2).join(" · ")}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full min-h-16 items-center gap-3 text-sm text-muted">
                <UserRound size={18} /> Be the first in this list.
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={saving || userStatus === openList}
            onClick={() => setEventStatus(event.id, openList)}
            className={`mt-4 h-10 w-full px-4 text-xs font-semibold transition active:scale-[0.98] ${
              userStatus === openList
                ? "border border-silver bg-transparent text-silver"
                : "border border-line bg-surface text-ink hover:border-silver btn-sweep"
            } disabled:cursor-default disabled:opacity-70`}
          >
            {saving
              ? "Saving..."
              : userStatus === openList
              ? `Your status: ${openList === "going" ? "Going" : "Interested"}`
              : openList === "going"
                ? "Confirm through booking"
                : "I'm interested"}
          </button>
          {error && (
            <p role="alert" className="mt-2 text-center text-[11px] leading-4 text-red-300">
              {error}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
