"use client";

import { useRef } from "react";
import { useDialog } from "@/lib/useDialog";
import { PersonPhoto } from "./ClubberCard";
import { CloseIcon, HeartIcon } from "./icons";

function matchLine(person, event) {
  const genre = person.sharedMusic?.[0];
  const music = genre ? ` and you both like ${genre.toLowerCase()}` : "";
  if (person.goingToo) return `You're both going${event?.isTonight ? " tonight" : ""}${music}. Say hi before the doors open.`;
  return genre ? `You both like ${genre.toLowerCase()}. Say hi and make a plan.` : "Say hi and make a plan.";
}

// The mutual-vibe moment: full screen, focus kept inside, Esc closes.
export default function MatchModal({ person, event, viewerImage, onClose, onMessage }) {
  const ref = useRef(null);
  useDialog(true, ref, onClose);

  return (
    <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="match-title" className="cl-dialog">
      <button type="button" className="cl-close" aria-label="Close (Esc)" onClick={onClose}>
        <CloseIcon size={14} />
        <span className="cl-num">Esc</span>
      </button>
      <div className="cl-match">
        {event && (
          <p className="cl-eyebrow">
            {event.name} · {event.venueShort} · <span className="cl-num">{event.time}</span>
          </p>
        )}
        <h2 id="match-title">You both vibed</h2>
        <div className="cl-pair">
          <figure>
            <div className="cl-photo">{viewerImage && <PersonPhoto src={viewerImage} alt="Your photo" sizes="270px" />}</div>
            <figcaption>You</figcaption>
          </figure>
          <span className="cl-heart" aria-hidden="true"><HeartIcon /></span>
          <figure>
            <div className="cl-photo"><PersonPhoto src={person.image} alt={`${person.name}'s photo`} sizes="270px" /></div>
            <figcaption>{[person.name, person.age].filter(Boolean).join(", ")}</figcaption>
          </figure>
        </div>
        <p className="cl-line">{matchLine(person, event)}</p>
        <div className="cl-row">
          <button type="button" className="cl-primary" onClick={onMessage}>Send a message</button>
          <button type="button" className="cl-ghost" onClick={onClose}>Keep swiping</button>
        </div>
      </div>
    </div>
  );
}
