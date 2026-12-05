"use client";

// Full-screen event view. The photo shares a layoutId with the card's photo, so
// the card appears to grow into this modal and shrink back when it closes.

import { useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { AtSign, CheckCircle2, Heart, X } from "lucide-react";
import { motion, useIsPresent } from "framer-motion";
import { useEventActivity } from "@/components/social/EventActivityProvider";
import GuestListRequest from "./GuestListRequest";
import { useDialog } from "@/lib/useDialog";
import { longDate } from "@/lib/eventDates";

// One shared motion language: a soft spring for the photo, short eased fades for the rest.
const SPRING = { type: "spring", stiffness: 260, damping: 32, mass: 0.9 };
const EASE = [0.22, 1, 0.36, 1];
const list = { hidden: {}, show: { transition: { delayChildren: 0.18, staggerChildren: 0.06 } }, exit: { transition: { staggerChildren: 0.02, staggerDirection: -1 } } };
const item = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: EASE } },
  exit: { opacity: 0, y: 6, transition: { duration: 0.12 } },
};

export default function EventModal({ event, counts, onClose }) {
  const { activity, setEventStatus, pendingEventId, error, errorEventId } = useEventActivity();
  const userStatus = activity[event.id];
  const saving = pendingEventId === event.id;
  const title = event.shortTitle || event.title;

  const dialogRef = useRef(null);
  // While the closing animation plays, the panel must not block the tiles behind it.
  const isPresent = useIsPresent();
  useDialog(isPresent, dialogRef, onClose);

  const facts = [
    ["Date", longDate(event.dateISO)],
    ["Time", event.time],
    ["Venue", event.venue],
    ["City", event.city],
    ["Entry", event.price],
  ].filter(([, value]) => value);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-stretch justify-center outline-none sm:items-center sm:p-6" ref={dialogRef} tabIndex={-1} style={{ pointerEvents: isPresent ? "auto" : "none" }} role="dialog" aria-modal="true" aria-label={title}>
      <motion.div
        className="absolute inset-0 bg-bg/90"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="relative flex max-h-full w-full max-w-[760px] flex-col overflow-hidden border-line bg-surface sm:rounded-lg sm:border"
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 12 }}
        transition={{ duration: 0.4, ease: EASE }}
      >
        <motion.div layoutScroll className="min-h-0 flex-1 overflow-y-auto">
        <motion.div
          layoutId={`event-image-${event.id}`}
          transition={SPRING}
          className="relative h-[34vh] min-h-52 w-full overflow-hidden border-b border-line bg-bg sm:h-[36vh]"
        >
          <Image
            src={event.image}
            alt=""
            fill
            quality={90}
            sizes="(min-width: 800px) 760px, 100vw"
            className="object-cover"
            unoptimized={event.image.startsWith("/api/events/media/")}
          />
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10" />
        </motion.div>

        <motion.div
          className="flex flex-col p-6 sm:p-8"
          variants={list}
          initial="hidden"
          animate="show"
          exit="exit"
        >
          <motion.p variants={item} className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">House party</motion.p>
          <motion.h2 variants={item} className="mt-3 text-3xl font-medium leading-[0.98] tracking-[-0.04em] text-ink [text-wrap:balance] sm:text-4xl">{title}</motion.h2>

          <motion.dl variants={item} className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-line py-5 sm:grid-cols-3">
            {facts.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</dt>
                <dd className="mt-1 text-sm leading-6 text-ink">{value}</dd>
              </div>
            ))}
          </motion.dl>

          {(event.description || event.entryConditions) && (
            <motion.div variants={item} className="mt-6">
              <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-silver">About this night</h3>
              {event.description && (
                <p className="mt-3 max-w-[60ch] whitespace-pre-line break-words text-sm leading-7 text-muted sm:text-base">{event.description}</p>
              )}
              {event.entryConditions && (
                <p className="mt-4 max-w-[60ch] whitespace-pre-line break-words text-[13px] leading-6 text-muted">
                  <span className="text-ink">Entry: </span>{event.entryConditions}
                </p>
              )}
            </motion.div>
          )}

          <motion.div variants={item}>
            <GuestListRequest event={event} userStatus={userStatus} />
          </motion.div>

          {event.promoter && (
            <motion.div variants={item} className="mt-5 flex items-center justify-between gap-3 text-sm text-muted">
              <a href={event.promoter.instagram} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1.5 transition hover:text-ink">
                <AtSign size={14} className="shrink-0" />
                <span className="truncate">{event.promoter.displayName}</span>
              </a>
              <span className="shrink-0">{event.promoter.completedEventCount} hosted</span>
            </motion.div>
          )}

        </motion.div>
        </motion.div>

        <div className="shrink-0 border-t border-line bg-surface p-4 sm:px-8 sm:py-5">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={saving || userStatus === "going"}
              onClick={() => setEventStatus(event.id, userStatus === "interested" ? "none" : "interested")}
              className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md border px-2 font-mono text-[10px] uppercase tracking-[0.06em] sm:px-3 sm:text-[11px] sm:tracking-[0.12em] transition active:scale-[0.98] disabled:cursor-default disabled:opacity-60 ${
                userStatus === "interested" ? "border-silver text-ink" : "border-line text-ink hover:border-silver/60"
              }`}
            >
              <Heart size={14} className="hidden sm:block" fill={userStatus === "interested" ? "currentColor" : "none"} />
              {userStatus === "interested" ? "Interested" : "I'm interested"} · {counts?.interested ?? 0}
            </button>
            <div
              className={`flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-md border px-2 font-mono text-[10px] uppercase tracking-[0.06em] sm:px-3 sm:text-[11px] sm:tracking-[0.12em] ${
                userStatus === "going" ? "border-wine bg-wine text-on-wine" : "border-line text-muted"
              }`}
            >
              <CheckCircle2 size={14} className="hidden sm:block" />
              {userStatus === "going" ? "You're going" : "Going"} · {counts?.going ?? 0}
            </div>
          </div>
          {error && errorEventId === event.id && (
            <p role="alert" className="mt-2 text-center text-[11px] leading-4 text-red-300">
              {error}
            </p>
          )}
        </div>

        <motion.button
          type="button"
          onClick={onClose}
          aria-label="Close event"
          initial={{ opacity: 0, scale: 0.6, rotate: -45 }}
          animate={{ opacity: 1, scale: 1, rotate: 0, transition: { delay: 0.25, duration: 0.35, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.1 } }}
          className="absolute right-4 top-4 z-10 flex size-11 items-center justify-center rounded-md border border-line bg-bg text-ink transition hover:border-silver active:scale-95"
        >
          <X size={18} />
        </motion.button>
      </motion.div>
    </div>,
    document.body,
  );
}
