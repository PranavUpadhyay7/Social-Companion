"use client";

// Under the party title on wide screens: one line on why the person on top is
// here, the music you share, and where you are in the stack.

import { motion } from "framer-motion";

const two = (value) => String(value).padStart(2, "0");

export default function DiscoverSide({ person, at, of, onOpen, reducedMotion }) {
  if (!person) return <aside className="dx-side" aria-hidden="true" />;
  const shared = person.sharedMusic || [];

  return (
    <aside className="dx-side" aria-label={`About ${person.name}`}>
      <motion.div
        key={person.id}
        className="dx-about"
        initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: "easeOut" }}
      >
        <p className="dx-label">Why {person.name}</p>
        <p className="dx-lead">{person.reasons[0]}</p>
        {shared.length > 0 && <p className="dx-label dx-music">{shared.slice(0, 3).join(" / ")}</p>}
        <button type="button" className="dx-textbutton" aria-haspopup="dialog" onClick={() => onOpen(person)}>Full profile</button>
      </motion.div>
      <p className="dx-count cl-num" aria-label={`${at} of ${of}`}>{two(at)} <span>/ {two(of)}</span></p>
    </aside>
  );
}
