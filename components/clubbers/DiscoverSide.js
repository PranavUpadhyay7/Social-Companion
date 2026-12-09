"use client";

// Right of the card on wide screens: what the card does not already say.
// Other parties you are both on, then the Door-verified line, then (with no
// shared party) one of their prompts as an opener. The party the card is
// about is left out: the card and the party picker already show it.

import { motion } from "framer-motion";
import NightsOut from "./NightsOut";

const two = (value) => String(value).padStart(2, "0");

export function sharedPlans(person, limit = 2) {
  return (person.events || [])
    .filter((night) => night.myStatus && night.id !== person.matchEventId)
    .sort((a, b) => a.dateISO.localeCompare(b.dateISO))
    .slice(0, limit);
}

const planLine = (night) => (night.status === "going" && night.myStatus === "going" ? `You're both going to ${night.name}` : `You're both into ${night.name}`);

export default function DiscoverSide({ person, at, of, onOpen, reducedMotion }) {
  if (!person) return <aside className="dx-side" aria-hidden="true" />;
  const plans = sharedPlans(person);
  const prompt = plans.length ? null : person.prompts?.[0];

  return (
    <aside className="dx-side" aria-label={`More about ${person.name}`}>
      <motion.div
        key={person.id}
        className="dx-about"
        initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.3, ease: "easeOut" }}
      >
        {plans.length > 0 && (
          <ul className="dx-plans">
            {plans.map((night) => (
              <li key={night.id}>
                <span className="dx-plan">{planLine(night)}</span>
                <span className="dx-planwhen">{night.when}</span>
              </li>
            ))}
          </ul>
        )}
        {prompt && (
          <div className="dx-opener">
            <p className="dx-label">{prompt.question}</p>
            <p className="dx-lead">“{prompt.answer}”</p>
          </div>
        )}
        <NightsOut band={person.nightsOut} />
        <button type="button" className="dx-textbutton" aria-haspopup="dialog" onClick={() => onOpen(person)}>See full profile</button>
      </motion.div>
      <p className="dx-count cl-num" aria-label={`${at} of ${of}`}>{two(at)} <span>/ {two(of)}</span></p>
    </aside>
  );
}
