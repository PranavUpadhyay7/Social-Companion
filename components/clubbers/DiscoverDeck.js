"use client";

// The Discover card stack. Left and right decide: the top card follows the
// pointer, tilts, and is thrown off to that side while the cards behind rise.
// Up and down scroll the person's profile: photos with text tiles between them.
// A trackpad or mouse wheel does both.

import { useEffect, useRef } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, usePresence, usePresenceData, useTransform } from "framer-motion";
import { placeLine } from "./ClubberCard";
import ProfileTiles from "./ProfileTiles";
import { MapPin, Route, ShieldCheck } from "lucide-react";
import { ChevronIcon, CloseIcon, HeartIcon } from "./icons";

const POSES = [
  { y: 0, scale: 1 },
  { y: 16, scale: 0.95 },
  { y: 32, scale: 0.9 },
];
const SETTLE = { type: "spring", stiffness: 420, damping: 34 };
const OFFSCREEN = 1300;

function StackCard({ person, depth, returnedFrom, onSwipe, onOpen, pull, controls, reducedMotion }) {
  const [present, remove] = usePresence();
  const way = usePresenceData();
  const x = useMotionValue(returnedFrom && !reducedMotion ? returnedFrom * OFFSCREEN : 0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-500, 0, 500], [-14, 0, 14]);
  const vibe = useTransform(x, [20, 120], [0, 1]);
  const pass = useTransform(x, [-120, -20], [1, 0]);
  // The second card rises as the top one is pulled away.
  const behind = depth === 1;
  const liftY = useTransform(() => (behind ? -16 * Math.abs(pull.get()) : 0));
  const liftScale = useTransform(() => (behind ? 1 + 0.05 * Math.abs(pull.get()) : 1));
  const shade = useTransform(() => (depth === 0 ? 0 : depth === 1 ? 0.45 * (1 - Math.abs(pull.get())) : 0.68));
  const dragged = useRef(false);
  const card = useRef(null);
  const gesture = useRef(null);
  const top = depth === 0 && present;
  const settle = reducedMotion ? { duration: 0 } : SETTLE;
  const scroller = () => card.current?.querySelector(".dx-scroll");

  useEffect(() => {
    if (!returnedFrom) return undefined;
    const back = animate(x, 0, SETTLE);
    return () => back.stop();
  }, [returnedFrom, x]);

  // Leaving: fly off from wherever the card is now.
  useEffect(() => {
    if (present) return undefined;
    if (reducedMotion) {
      remove();
      return undefined;
    }
    const flight = animate(x, way * OFFSCREEN, { duration: 0.55, ease: [0.36, 0.2, 0.6, 1] });
    const drop = animate(y, y.get() + 70, { duration: 0.55, ease: "easeIn" });
    flight.then(remove);
    return () => {
      flight.stop();
      drop.stop();
    };
  }, [present, reducedMotion, remove, way, x, y]);

  useMotionValueEvent(x, "change", (value) => {
    if (top) pull.set(Math.max(-1, Math.min(1, value / 140)));
  });

  // Scrolls the profile by most of a card, up or down.
  const scrollBy = (by) => scroller()?.scrollBy({ top: by * card.current.offsetHeight * 0.7, behavior: reducedMotion ? "auto" : "smooth" });
  const spring = () => {
    animate(x, 0, settle);
    animate(y, 0, settle);
  };

  // A drag is sideways (decide) or up and down (scroll), set by how it starts.
  // Fingers scroll natively; a mouse drag scrolls the profile here.
  const panStart = (event, info) => {
    dragged.current = true;
    x.stop();
    const sideways = Math.abs(info.offset.x) >= Math.abs(info.offset.y);
    gesture.current = sideways ? "swipe" : event.pointerType === "mouse" ? { from: scroller()?.scrollTop || 0 } : null;
  };
  const pan = (_, info) => {
    if (gesture.current === "swipe") {
      x.set(info.offset.x);
      y.set(info.offset.y * 0.25);
    } else if (gesture.current) {
      const list = scroller();
      if (list) list.scrollTop = gesture.current.from - info.offset.y;
    }
  };
  const panEnd = (_, info) => {
    const kind = gesture.current;
    gesture.current = null;
    if (kind !== "swipe") return;
    // A short, quick flick counts as much as a long, slow drag.
    const reach = info.offset.x + info.velocity.x * 0.15;
    const far = Math.abs(reach) > card.current.offsetWidth * 0.32 && Math.abs(info.offset.x) > 36;
    if (far && Math.sign(reach) === Math.sign(info.offset.x)) onSwipe(Math.sign(reach));
    else spring();
  };

  // The wheel handler and the keyboard work on whichever card is on top.
  useEffect(() => {
    if (!top) return undefined;
    const mine = { x, width: () => card.current.offsetWidth, swipe: onSwipe, scrollBy, scrollPixels: (top) => scroller()?.scrollBy({ top }), spring };
    controls.current = mine;
    return () => {
      if (controls.current === mine) controls.current = null;
    };
  });

  const { area, distance } = placeLine(person);
  const name = [person.name, person.age].filter(Boolean).join(", ");
  // A drag ends with a click; that click must not also act. Keyboard clicks have no pointer.
  const tapped = (event) => !dragged.current || event.detail === 0;

  const hero = (
    <div className="cl-fade">
      <button type="button" className="cl-about" aria-haspopup="dialog" tabIndex={top ? 0 : -1} onClick={(event) => tapped(event) && onOpen(person)}>
        <span className="dx-eyebrow cl-num">
          {person.goingToo && <span className="dx-going">Going too</span>}
          {person.seenLabel && <span className="dx-seen">{person.seenLabel}</span>}
          {person.nightsOut && <span className="dx-verified"><ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />Door-verified</span>}
          {area && <span className="dx-place"><MapPin size={13} strokeWidth={1.75} aria-hidden="true" />{area}</span>}
          {distance && <span className="dx-place"><Route size={13} strokeWidth={1.75} aria-hidden="true" />{distance}</span>}
        </span>
        <h2 className="cl-name">{name}</h2>
        <span className="cl-reason dx-cardreason">{person.reason}</span>
        <span className="sr-only">Open profile</span>
      </button>
      {top && <ChevronIcon way="down" className="dx-more" aria-hidden="true" />}
    </div>
  );

  return (
    <motion.div
      className="dx-layer"
      style={{ zIndex: present ? 3 - depth : 5, pointerEvents: top ? "auto" : "none" }}
      initial={reducedMotion || returnedFrom ? false : { opacity: 0, y: 90, scale: 0.86 }}
      animate={{ opacity: 1, ...POSES[depth] }}
      transition={reducedMotion ? { duration: 0 } : { ...SETTLE, delay: depth * 0.06 }}
      data-top={top}
      inert={!top}
    >
      <motion.div className="dx-lift" style={{ y: liftY, scale: liftScale }}>
        <motion.article
          ref={card}
          aria-label={name}
          className="dx-card"
          style={{ x, y, rotate }}
          onPointerDown={() => (dragged.current = false)}
          onPanStart={top ? panStart : undefined}
          onPan={top ? pan : undefined}
          onPanEnd={top ? panEnd : undefined}
        >
          <ProfileTiles person={person} top={depth === 0} reducedMotion={reducedMotion} hero={hero} />
          <motion.span aria-hidden="true" className="dx-stamp dx-stamp-vibe" style={{ opacity: vibe }}>Vibe</motion.span>
          <motion.span aria-hidden="true" className="dx-stamp dx-stamp-pass" style={{ opacity: pass }}>Pass</motion.span>
          <motion.span aria-hidden="true" className="dx-shade" style={{ opacity: shade }} />
        </motion.article>
      </motion.div>
    </motion.div>
  );
}

// Two-finger trackpad swipes and the mouse wheel. Sideways decides, once per
// gesture, ignoring the momentum after it; up and down scroll the profile as
// normal.
function useWheel(area, controls) {
  useEffect(() => {
    const element = area.current;
    let total = 0;
    let axis = null;
    let done = false;
    let timer;
    const end = () => {
      if (!done && axis === "x") controls.current?.spring();
      total = 0;
      axis = null;
      done = false;
    };
    const wheel = (event) => {
      if (event.ctrlKey) return;
      clearTimeout(timer);
      timer = setTimeout(end, 170);
      axis ||= Math.abs(event.deltaX) > Math.abs(event.deltaY) ? "x" : "y";
      if (axis === "y") return;
      // Also stops a sideways swipe from going back a page.
      event.preventDefault();
      const top = controls.current;
      if (done || !top) return;
      total -= event.deltaX * (event.deltaMode === 1 ? 32 : 1);
      top.x.stop();
      top.x.set(total);
      if (Math.abs(total) > top.width() * 0.36) {
        done = true;
        top.swipe(Math.sign(total));
      }
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(timer);
      element.removeEventListener("wheel", wheel);
    };
  }, [area, controls]);
}

export default function DiscoverDeck({ people, direction, returned, onSwipe, onOpen, pull, controls, reducedMotion }) {
  const area = useRef(null);
  useWheel(area, controls);
  const topId = people[0]?.id;
  useEffect(() => {
    pull.set(0);
  }, [topId, pull]);

  return (
    <div ref={area} className="absolute inset-0">
      <AnimatePresence custom={direction}>
        {people.map((person, depth) => (
          <StackCard
            key={person.id}
            person={person}
            depth={depth}
            returnedFrom={returned?.id === person.id ? returned.way : 0}
            onSwipe={onSwipe}
            onOpen={onOpen}
            pull={pull}
            controls={controls}
            reducedMotion={reducedMotion}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

// Pass and Vibe. Each grows as the card is dragged towards it.
export function DiscoverActions({ pull, onPass, onVibe, disabled }) {
  const passScale = useTransform(pull, [-1, 0], [1.04, 1]);
  const vibeScale = useTransform(pull, [0, 1], [1, 1.04]);
  return (
    <div className="cl-actions">
      <motion.span style={{ scale: passScale }}>
        <motion.button type="button" className="cl-pass" disabled={disabled} onClick={onPass} whileTap={{ scale: 0.92 }}><CloseIcon />Pass</motion.button>
      </motion.span>
      <motion.span style={{ scale: vibeScale }}>
        <motion.button type="button" className="cl-vibe" disabled={disabled} onClick={onVibe} whileTap={{ scale: 0.92 }}><HeartIcon size={18} stroke={1.8} />Vibe</motion.button>
      </motion.span>
    </div>
  );
}
