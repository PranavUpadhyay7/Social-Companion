"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import ClubberCard from "./ClubberCard";

// The card's place on screen. A swiped card flies off to the side it was sent.
export default function CardSlot({ cardKey, person, direction, onSwipe, onOpen }) {
  const reducedMotion = useReducedMotion();
  return (
    <div className="cl-slot">
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={cardKey}
          className="absolute inset-0"
          custom={direction}
          variants={{ enter: { opacity: 0 }, show: { opacity: 1, x: 0 }, leave: (way) => (reducedMotion ? { opacity: 0 } : { opacity: 0, x: way * 220 }) }}
          initial="enter"
          animate="show"
          exit="leave"
          transition={{ duration: reducedMotion ? 0 : 0.25, ease: "easeOut" }}
        >
          <ClubberCard person={person} onSwipe={onSwipe} onOpen={onOpen} reducedMotion={reducedMotion} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// Pass and Vibe on their own, as the command centre and lineup draw them.
export function PassVibe({ onPass, onVibe, disabled }) {
  return (
    <div className="cl-actions">
      <button type="button" className="cl-pass" disabled={disabled} onClick={onPass}>Pass</button>
      <button type="button" className="cl-vibe" disabled={disabled} onClick={onVibe}>Vibe</button>
    </div>
  );
}
