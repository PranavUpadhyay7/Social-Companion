"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AtSign, CheckCircle2, Heart, UserRound, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useEventActivity } from "@/components/social/EventActivityProvider";
import ReportDialog from "./ReportDialog";
import EventModal from "./EventModal";
import PersonAvatar from "./PersonAvatar";
import { dateParts } from "@/lib/eventDates";

export default function EventCard({ event, featured = false, counts, authenticated = false, priority = false }) {
  const [openList, setOpenList] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [people, setPeople] = useState({ interested: [], going: [] });
  const [peopleLoading, setPeopleLoading] = useState(false);
  const { activity, setEventStatus, pendingEventId, error, errorEventId } = useEventActivity();
  const userStatus = activity[event.id];
  const saving = pendingEventId === event.id;
  const interested = people.interested;
  const going = people.going;
  const visiblePeople = openList === "going" ? going : interested;

  const openAttendees = (status) => setOpenList((current) => (current === status ? null : status));
  const listOpen = openList !== null;

  // Load the people when a list opens, and again after my own choice changes.
  useEffect(() => {
    if (!listOpen || !authenticated) return undefined;
    let active = true;
    setPeopleLoading(true);
    fetch(`/api/events/${event.id}/attendees`, { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (response.ok && active) setPeople({ interested: payload.interested || [], going: payload.going || [] });
      })
      .catch(() => null)
      .finally(() => active && setPeopleLoading(false));
    return () => {
      active = false;
    };
  }, [listOpen, authenticated, event.id, userStatus]);

  const city = event.city || "";
  const { month, day } = dateParts(event.dateISO);

  return (
    <article
      className={`group relative flex flex-col overflow-hidden rounded-lg border border-line bg-surface transition-colors duration-150 hover:border-silver/50 ${
        featured ? "sm:col-span-2 xl:col-span-2" : ""
      }`}
    >
      <motion.div layoutId={`event-image-${event.id}`} transition={{ type: "spring", stiffness: 260, damping: 32, mass: 0.9 }} className={`relative flex-1 overflow-hidden border-b border-line bg-bg ${featured ? "aspect-[16/10] sm:aspect-[21/9] xl:aspect-[2.6/1]" : "aspect-[4/3]"}`}>
        <Image
          src={event.image}
          alt=""
          fill
          sizes={featured ? "(min-width: 1280px) 66vw, (min-width: 640px) 100vw, 100vw" : "(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"}
          quality={90}
          priority={priority}
          className="object-cover"
          unoptimized={event.image.startsWith("/api/events/media/")}
        />
        <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
        <div className="absolute left-4 top-4 flex flex-col items-center rounded-md border border-line bg-bg px-3 py-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-silver">{month}</span>
          <span className="text-xl font-medium leading-none tracking-[-0.03em] text-ink">{day}</span>
        </div>
      </motion.div>

      <div className="flex flex-col p-5">
        <h3 className={`font-medium tracking-[-0.03em] text-ink [text-wrap:balance] ${featured ? "text-2xl sm:text-3xl" : "text-xl"}`}>
          <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-haspopup="dialog"
            className="text-left after:absolute after:inset-0 after:z-10 after:cursor-pointer after:content-['']"
          >
            {event.shortTitle || event.title}
          </button>
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          {[event.venue, event.time].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-3 flex items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em]">
          <span className="text-silver">{city}</span>
          {event.price && <span className="text-ink">{event.price}</span>}
        </div>
        {event.promoter && (
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3 text-[11px] text-muted">
            <a href={event.promoter.instagram} target="_blank" rel="noreferrer" className="relative z-10 inline-flex min-w-0 items-center gap-1.5 truncate transition hover:text-ink">
              <AtSign size={13} className="shrink-0" />
              <span className="truncate">{event.promoter.displayName}</span>
            </a>
            <span className="shrink-0">{event.promoter.completedEventCount} hosted</span>
          </div>
        )}

        <div className="relative z-10 mt-auto grid grid-cols-2 gap-2 pt-5">
          <button
            type="button"
            onClick={() => openAttendees("interested")}
            aria-expanded={openList === "interested"}
            className={`flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md border px-2 font-mono text-[10px] uppercase tracking-[0.08em] sm:px-3 sm:tracking-[0.12em] transition active:scale-[0.98] ${
              openList === "interested" ? "border-silver text-ink" : "border-line text-ink hover:border-silver/60"
            }`}
          >
            <Heart size={13} className="hidden sm:block" fill={userStatus === "interested" ? "currentColor" : "none"} />
            Interested · {counts?.interested ?? 0}
          </button>
          <button
            type="button"
            onClick={() => openAttendees("going")}
            aria-expanded={openList === "going"}
            className={`flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-md border px-2 font-mono text-[10px] uppercase tracking-[0.08em] sm:px-3 sm:tracking-[0.12em] transition active:scale-[0.98] ${
              userStatus === "going"
                ? "border-wine bg-wine text-on-wine hover:border-wine-hover hover:bg-wine-hover"
                : openList === "going"
                  ? "border-silver text-ink"
                  : "border-line text-ink hover:border-silver/60"
            }`}
          >
            <CheckCircle2 size={13} className="hidden sm:block" />
            Going · {counts?.going ?? 0}
          </button>
        </div>
        {(event.uploaded || event.venueConfirmed) && (
          <div className="relative z-10 mt-3 flex items-center justify-between gap-3 text-[11px]">
            <span className={event.venueConfirmed ? "text-silver" : "text-muted"}>{event.venueConfirmed ? "Venue confirmed" : "Venue confirmation pending"}</span>
            <ReportDialog event={event} />
          </div>
        )}
      </div>

      {openList && (
        <div className="absolute inset-0 z-20 flex flex-col rounded-lg bg-surface p-5 text-ink sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-silver">
                {openList === "going" ? "Confirmed going" : "People interested"}
              </p>
              <h4 className="mt-2 text-xl font-semibold tracking-[-0.03em]">
                {event.shortTitle || event.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setOpenList(null)}
              aria-label="Close attendee list"
              className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line text-ink transition hover:border-silver hover:text-ink active:scale-95"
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
                    className="flex items-center gap-3 rounded-md border border-line p-2.5"
                  >
                    <PersonAvatar name={person.name} image={person.image} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{[person.name, person.age].filter(Boolean).join(", ")}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">{person.music.slice(0, 2).join(" · ")}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full min-h-16 items-center gap-3 text-sm text-muted">
                <UserRound size={18} />
                {authenticated ? (
                  "Be the first in this list."
                ) : (
                  <span>
                    <Link href="/auth?callbackUrl=%2Fevents" className="text-ink underline underline-offset-4 hover:text-silver">Log in</Link> to see who&apos;s on this list.
                  </span>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={saving || userStatus === "going"}
            aria-haspopup={openList === "going" ? "dialog" : undefined}
            onClick={() => {
              if (openList === "going") {
                setOpenList(null);
                setExpanded(true);
                return;
              }
              setEventStatus(event.id, userStatus === "interested" ? "none" : "interested");
            }}
            className={`mt-4 min-h-11 w-full rounded-md px-4 text-xs font-semibold transition active:scale-[0.98] ${
              userStatus === openList
                ? "border border-silver bg-transparent text-silver hover:bg-line"
                : "border border-line bg-surface text-ink hover:border-silver"
            } disabled:cursor-default disabled:opacity-70`}
          >
            {saving
              ? "Saving..."
              : userStatus === "going"
                ? "You're going"
                : userStatus === openList
                  ? "Remove my interest"
                  : openList === "going"
                    ? "How to get on the list"
                    : "I'm interested"}
          </button>
          {error && errorEventId === event.id && (
            <p role="alert" className="mt-2 text-center text-[11px] leading-4 text-red-300">
              {error}
            </p>
          )}
        </div>
      )}

      <AnimatePresence>
        {expanded && <EventModal event={event} counts={counts} onClose={() => setExpanded(false)} />}
      </AnimatePresence>
    </article>
  );
}
