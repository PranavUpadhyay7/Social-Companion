"use client";

// Everyone you passed on, newest first, so you can change your mind. A vibe
// from here works like one from the deck, matches included.

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, MessageCircle, X } from "lucide-react";
import OverlayPortal from "./OverlayPortal";
import { PersonPhoto } from "./ClubberCard";

function ago(iso, now = Date.now()) {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (!Number.isFinite(days) || days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

export default function PassedPanel({ open, onClose, onVibe, onMessage }) {
  const [people, setPeople] = useState(null);
  const [error, setError] = useState("");
  // id -> "saving" | "vibed" | { conversationId }
  const [done, setDone] = useState({});
  const reducedMotion = useReducedMotion();
  // Closing reports whether anyone was vibed, so the deck can reload.
  const changed = useRef(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    let live = true;
    setPeople(null);
    setDone({});
    setError("");
    changed.current = false;
    fetch("/api/clubbers/passed", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error);
        if (live) setPeople(payload.people);
      })
      .catch((failure) => live && setError(failure.message || "The people you passed could not be loaded."));
    const escape = (event) => event.key === "Escape" && closeRef.current(changed.current);
    window.addEventListener("keydown", escape);
    return () => {
      live = false;
      window.removeEventListener("keydown", escape);
    };
  }, [open]);

  const close = () => onClose(changed.current);

  const vibe = async (person) => {
    setDone((value) => ({ ...value, [person.id]: "saving" }));
    const result = await onVibe(person);
    if (!result.ok) {
      setDone(({ [person.id]: _, ...rest }) => rest);
      setError(result.error || `Could not vibe with ${person.name}.`);
      return;
    }
    changed.current = true;
    setDone((value) => ({ ...value, [person.id]: result.conversation ? { conversationId: result.conversation.id } : "vibed" }));
  };

  return (
    <OverlayPortal>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[76] flex items-end justify-center bg-bg/90 sm:items-center sm:p-5"
            onMouseDown={(event) => event.target === event.currentTarget && close()}
          >
            <motion.section
              role="dialog"
              aria-modal="true"
              aria-labelledby="passed-title"
              initial={reducedMotion ? false : { y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 12, opacity: 0 }}
              className="cl-passed relative max-h-[86dvh] w-full max-w-[640px] overflow-y-auto border border-line bg-surface p-5 sm:p-8"
            >
              <button type="button" onClick={close} aria-label="Close" className="cl-passed-close"><X size={18} aria-hidden="true" /></button>
              <h2 id="passed-title" className="cl-passed-title">People you passed</h2>
              <p className="cl-passed-note">Changed your mind? Vibe them here. Everyone else comes back to your deck by themselves after 3 days.</p>

              {error && <p role="alert" className="cl-passed-error">{error}</p>}
              {!people && !error && <p role="status" className="cl-passed-note">Loading…</p>}
              {people?.length === 0 && <p className="cl-passed-note">Nobody here. People you pass on show up in this list.</p>}

              {people?.length > 0 && (
                <ul className="cl-passed-list">
                  {people.map((person) => {
                    const state = done[person.id];
                    return (
                      <li key={person.id}>
                        <span className="cl-passed-photo"><PersonPhoto thumb src={person.image} alt="" sizes="56px" /></span>
                        <span className="cl-passed-who">
                          <span className="cl-passed-name">{[person.name, person.age].filter(Boolean).join(", ")}</span>
                          <span className="cl-passed-when cl-num">{[person.eventName && `Passed on ${person.eventName}`, ago(person.passedAt)].filter(Boolean).join(", ")}</span>
                        </span>
                        {state?.conversationId ? (
                          <button type="button" className="cl-passed-act" data-on="true" onClick={() => onMessage(state.conversationId)}><MessageCircle size={15} aria-hidden="true" />Matched, message</button>
                        ) : state === "vibed" ? (
                          <span className="cl-passed-act" data-on="true" role="status"><Heart size={15} aria-hidden="true" />Vibed</span>
                        ) : (
                          <button type="button" className="cl-passed-act" disabled={state === "saving"} onClick={() => vibe(person)} aria-label={`Vibe with ${person.name}`}>
                            <Heart size={15} aria-hidden="true" />Vibe
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </OverlayPortal>
  );
}
