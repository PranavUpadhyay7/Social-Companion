"use client";

// The Discover card stack. Left and right decide: the top card follows the
// pointer, tilts, and is thrown off to that side while the cards behind rise.
// Up and down look: the pictures inside the card slide with the pointer.
// A trackpad or mouse wheel does both.

import { useEffect, useRef } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, usePresence, usePresenceData, useTransform } from "framer-motion";
import { PersonPhoto, placeLine } from "./ClubberCard";
import { ChevronIcon, CloseIcon, HeartIcon, UndoIcon } from "./icons";

const POSES = [
  { y: 0, scale: 1 },
  { y: 16, scale: 0.95 },
  { y: 32, scale: 0.9 },
];
const SETTLE = { type: "spring", stiffness: 420, damping: 34 };
const OFFSCREEN = 1300;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
// Dragging past the first or last picture gets stiffer.
const resist = (value, last) => (value < 0 ? value * 0.25 : value > last ? last + (value - last) * 0.25 : value);

function CardPhotos({ person, shown, track, top, reducedMotion }) {
  // Behind the top card only the main picture is needed.
  const uploads = top ? person.uploads.slice(0, 5) : person.uploads.slice(0, 1);
  return (
    <motion.div className="dx-track" style={{ y: track }}>
      {uploads.map((upload, index) => {
        const on = index === (top ? shown : 0);
        return (
          <div key={upload.id} className="dx-photo" style={{ top: `${index * 100}%` }} data-on={on} aria-hidden={!on}>
            {upload.type === "video" ? (
              <video src={upload.url} aria-label={upload.alt} autoPlay={on && top && !reducedMotion} muted loop playsInline preload="metadata" />
            ) : (
              <PersonPhoto src={upload.url} alt={on ? upload.alt : ""} sizes="(min-width: 768px) 480px, 100vw" priority={index === 0} eager={top} />
            )}
          </div>
        );
      })}
    </motion.div>
  );
}

// Up, one dot for each picture, and down, on the edge of the card.
function PictureRail({ count, at, onGo, onPick }) {
  return (
    <div className="dx-rail" role="group" aria-label="Pictures">
      <button type="button" className="dx-arrow" aria-label="Previous picture" disabled={at === 0} onClick={(event) => onGo(event, -1)}><ChevronIcon way="up" /></button>
      {Array.from({ length: count }, (_, index) => (
        <button key={index} type="button" className="dx-dot" aria-label={`Picture ${index + 1} of ${count}`} aria-current={index === at ? "true" : undefined} onClick={(event) => onPick(event, index)}><span /></button>
      ))}
      <button type="button" className="dx-arrow" aria-label="Next picture" disabled={at === count - 1} onClick={(event) => onGo(event, 1)}><ChevronIcon way="down" /></button>
    </div>
  );
}

function StackCard({ person, depth, returnedFrom, shown, onPhoto, onSwipe, onOpen, pull, controls, reducedMotion }) {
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
  const uploads = person.uploads.slice(0, 5);
  const last = uploads.length - 1;
  const at = Math.min(shown, last);
  // Where the picture track is, counted in pictures.
  const position = useMotionValue(at);
  const track = useTransform(position, (value) => `${-value * 100}%`);
  const settle = reducedMotion ? { duration: 0 } : SETTLE;

  useEffect(() => {
    const slide = animate(position, at, reducedMotion ? { duration: 0 } : SETTLE);
    return () => slide.stop();
  }, [at, position, reducedMotion]);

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

  // Moves one picture on or back; at either end the picture just nudges.
  const go = (by) => {
    const next = clamp(at + by, 0, last);
    if (next !== at) onPhoto(next);
    else if (!reducedMotion && last > 0) animate(position, [at, at + by * 0.07, at], { duration: 0.32 });
  };
  const spring = () => {
    animate(x, 0, settle);
    animate(y, 0, settle);
  };

  // A drag is either sideways (decide) or up and down (pictures), set by how it starts.
  const panStart = (_, info) => {
    dragged.current = true;
    x.stop();
    position.stop();
    gesture.current = Math.abs(info.offset.x) >= Math.abs(info.offset.y) || last === 0 ? "swipe" : "pictures";
  };
  const pan = (_, info) => {
    if (gesture.current === "swipe") {
      x.set(info.offset.x);
      y.set(info.offset.y * 0.25);
    } else if (gesture.current === "pictures") {
      position.set(resist(at - info.offset.y / card.current.offsetHeight, last));
    }
  };
  const panEnd = (_, info) => {
    const kind = gesture.current;
    gesture.current = null;
    if (kind === "swipe") {
      // A short, quick flick counts as much as a long, slow drag.
      const reach = info.offset.x + info.velocity.x * 0.15;
      const far = Math.abs(reach) > card.current.offsetWidth * 0.32 && Math.abs(info.offset.x) > 36;
      if (far && Math.sign(reach) === Math.sign(info.offset.x)) onSwipe(Math.sign(reach));
      else spring();
    } else if (kind === "pictures") {
      const reach = info.offset.y + info.velocity.y * 0.15;
      const next = Math.abs(reach) > card.current.offsetHeight * 0.16 ? clamp(at - Math.sign(reach), 0, last) : at;
      if (next !== at) onPhoto(next);
      else animate(position, at, settle);
    }
  };

  // The wheel handler on the stack works on whichever card is on top.
  useEffect(() => {
    if (!top) return undefined;
    const mine = { x, width: () => card.current.offsetWidth, swipe: onSwipe, go, spring };
    controls.current = mine;
    return () => {
      if (controls.current === mine) controls.current = null;
    };
  });

  const { area, distance } = placeLine(person);
  const name = [person.name, person.age].filter(Boolean).join(", ");
  // A drag ends with a click; that click must not also act. Keyboard clicks have no pointer.
  const tapped = (event) => !dragged.current || event.detail === 0;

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
          <CardPhotos person={person} shown={at} track={track} top={depth === 0} reducedMotion={reducedMotion} />
          {depth === 0 && uploads.length > 1 && (
            <>
              {/* Tapping the sides is a shortcut for the arrows on the rail. */}
              <button type="button" tabIndex={-1} aria-hidden="true" className="dx-tap left-0" data-tap="previous" onClick={(event) => tapped(event) && go(-1)} />
              <button type="button" tabIndex={-1} aria-hidden="true" className="dx-tap right-0" data-tap="next" onClick={(event) => tapped(event) && go(1)} />
              <PictureRail count={uploads.length} at={at} onGo={(event, by) => tapped(event) && go(by)} onPick={(event, index) => tapped(event) && onPhoto(index)} />
              <p className="sr-only" aria-live="polite">Picture {at + 1} of {uploads.length}</p>
            </>
          )}
          <motion.span aria-hidden="true" className="dx-stamp dx-stamp-vibe" style={{ opacity: vibe }}>Vibe</motion.span>
          <motion.span aria-hidden="true" className="dx-stamp dx-stamp-pass" style={{ opacity: pass }}>Pass</motion.span>
          <div className="cl-fade">
            <button type="button" className="cl-about" aria-haspopup="dialog" onClick={(event) => tapped(event) && onOpen(person)}>
              <span className="cl-namerow">
                <h2 className="cl-name">{name}</h2>
                {person.goingToo && <span className="cl-badge">Going too</span>}
              </span>
              {(area || distance) && (
                <span className="cl-where">
                  {area}
                  {area && distance ? " · " : ""}
                  {distance && <span className="cl-num">{distance}</span>}
                </span>
              )}
              <span className="cl-reason dx-cardreason">{person.reason}</span>
              <span className="sr-only">Open profile</span>
            </button>
          </div>
          <motion.span aria-hidden="true" className="dx-shade" style={{ opacity: shade }} />
        </motion.article>
      </motion.div>
    </motion.div>
  );
}

// Two-finger trackpad swipes and the mouse wheel. One gesture does one thing,
// and the momentum that follows it is ignored.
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
      // Also stops a sideways swipe from going back a page.
      event.preventDefault();
      clearTimeout(timer);
      timer = setTimeout(end, 170);
      const top = controls.current;
      if (done || !top) return;
      const scale = event.deltaMode === 1 ? 32 : 1;
      axis ||= Math.abs(event.deltaX) > Math.abs(event.deltaY) ? "x" : "y";
      if (axis === "x") {
        total -= event.deltaX * scale;
        top.x.stop();
        top.x.set(total);
        if (Math.abs(total) > top.width() * 0.36) {
          done = true;
          top.swipe(Math.sign(total));
        }
      } else {
        total += event.deltaY * scale;
        if (Math.abs(total) > 30) {
          done = true;
          top.go(Math.sign(total));
        }
      }
    };
    element.addEventListener("wheel", wheel, { passive: false });
    return () => {
      clearTimeout(timer);
      element.removeEventListener("wheel", wheel);
    };
  }, [area, controls]);
}

export default function DiscoverDeck({ people, direction, returned, shown, onPhoto, onSwipe, onOpen, pull, reducedMotion }) {
  const area = useRef(null);
  const controls = useRef(null);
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
            shown={depth === 0 ? shown : 0}
            onPhoto={onPhoto}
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

// Undo, Pass and Vibe. Pass or Vibe grows as the card is dragged towards it.
export function DiscoverActions({ pull, onUndo, onPass, onVibe, canUndo, disabled }) {
  const passScale = useTransform(pull, [-1, 0], [1.16, 1]);
  const vibeScale = useTransform(pull, [0, 1], [1, 1.16]);
  return (
    <div className="cl-actions">
      <motion.button type="button" className="cl-undo" aria-label="Undo last swipe" disabled={!canUndo} onClick={onUndo} whileTap={{ scale: 0.88 }}><UndoIcon /></motion.button>
      <motion.span style={{ scale: passScale }}>
        <motion.button type="button" className="cl-pass" disabled={disabled} onClick={onPass} whileTap={{ scale: 0.92 }}><CloseIcon />Pass</motion.button>
      </motion.span>
      <motion.span style={{ scale: vibeScale }}>
        <motion.button type="button" className="cl-vibe" disabled={disabled} onClick={onVibe} whileTap={{ scale: 0.92 }}><HeartIcon size={18} stroke={1.8} />Vibe</motion.button>
      </motion.span>
    </div>
  );
}
