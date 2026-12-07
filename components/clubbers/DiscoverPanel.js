"use client";

// Beside the stack on wide screens: why this person is here, their other
// pictures, and what they say about themselves.

import { motion } from "framer-motion";
import { genresOf } from "@/lib/deck.mjs";
import { PersonPhoto } from "./ClubberCard";
import { PlayIcon } from "./icons";

export default function DiscoverPanel({ person, shown, onPhoto, onOpen, reducedMotion }) {
  const uploads = person.uploads.slice(0, 5);
  const shared = new Set((person.sharedMusic || []).map((genre) => genre.toLowerCase()));
  const music = genresOf(person).sort((a, b) => Number(shared.has(b.toLowerCase())) - Number(shared.has(a.toLowerCase())));
  const [lead, ...more] = person.reasons;
  const part = {
    hidden: { opacity: 0, y: reducedMotion ? 0 : 14 },
    show: { opacity: 1, y: 0, transition: { duration: reducedMotion ? 0 : 0.3, ease: "easeOut" } },
  };

  return (
    <aside className="dx-panel" aria-label={`About ${person.name}`}>
      <motion.div key={person.id} className="dx-panelbody" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: reducedMotion ? 0 : 0.05 } } }}>
        <motion.div variants={part} className="dx-why">
          <h2>{lead}</h2>
          {more.length > 0 && <ul>{more.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
        </motion.div>

        {uploads.length > 1 && (
          <motion.div variants={part} className="dx-strip" role="group" aria-label={`${person.name}'s pictures`}>
            {uploads.map((upload, index) => (
              <button key={upload.id} type="button" aria-label={`Picture ${index + 1} of ${uploads.length}`} aria-pressed={index === shown} onClick={() => onPhoto(index)}>
                {upload.type === "video" ? <span className="dx-clip"><PlayIcon /></span> : <PersonPhoto src={upload.url} sizes="80px" />}
              </button>
            ))}
          </motion.div>
        )}

        <motion.p variants={part} className="dx-bio">{person.bio}</motion.p>

        {music.length > 0 && (
          <motion.ul variants={part} className="cl-pills" aria-label="Music">
            {music.map((genre) => {
              const both = shared.has(genre.toLowerCase());
              return <li key={genre} data-shared={both}>{genre}{both && <span className="sr-only"> (you share this)</span>}</li>;
            })}
          </motion.ul>
        )}

        <motion.button variants={part} type="button" className="cl-ghost dx-more" aria-haspopup="dialog" onClick={() => onOpen(person)}>See full profile</motion.button>
      </motion.div>
    </aside>
  );
}
