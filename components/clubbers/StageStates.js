"use client";

import Link from "next/link";
import { useState } from "react";
import { History, RotateCcw, Share2 } from "lucide-react";
import { PersonPhoto } from "./ClubberCard";
import { TAB_LABELS } from "./EventHeader";
import { CloseIcon, HeartIcon } from "./icons";

export function Actions({ onPass, onVibe, disabled }) {
  return (
    <>
      <button type="button" className="cl-pass" disabled={disabled} onClick={onPass}><CloseIcon />Pass</button>
      <button type="button" className="cl-vibe" disabled={disabled} onClick={onVibe}><HeartIcon size={18} stroke={1.8} />Vibe</button>
    </>
  );
}

export function LoadingStage({ eventName }) {
  return (
    <div className="dx-wrap">
      <div className="dx" aria-label="Loading people">
        <div className="dx-play">
          <div className="dx-slot">
            <div className="dx-ghostcard" style={{ transform: "translateY(32px) scale(0.9)", opacity: 0.35 }} />
            <div className="dx-ghostcard" style={{ transform: "translateY(16px) scale(0.95)", opacity: 0.6 }} />
            <div className="dx-ghostcard">
              <div className="cl-pulse absolute inset-0 bg-skeleton" />
              <div className="absolute inset-x-6 bottom-6 flex flex-col gap-3">
                <span className="cl-pulse h-[26px] w-[55%] rounded-lg bg-line" />
                <span className="cl-pulse h-3.5 w-[38%] rounded-md bg-line" />
                <span className="cl-pulse h-3.5 w-[80%] rounded-md bg-line" />
              </div>
            </div>
          </div>
          <div className="cl-actions"><Actions disabled /></div>
          <p role="status" className="cl-status">Finding people {eventName ? `going to ${eventName}` : "for your nights"}</p>
        </div>
      </div>
    </div>
  );
}

const TITLES = {
  same: (event) => `You've seen everyone going to ${event.name}`,
  interests: () => "You've seen everyone interested in your nights",
  city: (event) => `You've seen everyone in ${event.city}`,
};

// Shares the app with a friend, or copies the link where sharing isn't there.
function InviteButton({ event }) {
  const [copied, setCopied] = useState(false);
  const invite = async () => {
    const url = `${window.location.origin}/events`;
    const text = `I'm looking at ${event.name} on SceneMates. Come find people to go with.`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "SceneMates", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Closing the share sheet is not an error.
    }
  };
  return (
    <button type="button" className="cl-link" onClick={invite}>
      <Share2 size={14} aria-hidden="true" />
      <span aria-live="polite">{copied ? "Link copied" : "Invite friends"}</span>
    </button>
  );
}

// The end of a deck: why it ran out, and somewhere to go next (another tab,
// another party, the people you passed, or friends to invite).
export function EmptyStage({ tab, event, events = [], counts, seen, limit, onTab, onEvent, onPassed, onResetDemo }) {
  const others = Object.keys(TAB_LABELS).filter((id) => id !== tab);
  const elsewhere = [
    others.includes("same") && counts.same > 0 && [counts.same, `going to ${event.name}`],
    others.includes("interests") && counts.interests > 0 && [counts.interests, "interested in your nights"],
    others.includes("city") && counts.city > 0 && [counts.city, "out in the city"],
  ].filter(Boolean);
  const held = limit?.held || 0;
  const parties = events.filter((night) => night.id !== event.id).slice(0, 3);

  return (
    <section className="cl-empty">
      <div className="cl-tiles" aria-hidden="true">
        {seen.slice(-2).map((person) => <div key={person.id} className="cl-tile"><PersonPhoto thumb src={person.image} sizes="72px" /></div>)}
        <div className="cl-tile cl-tile-blank" />
      </div>
      <h2>{held > 0 ? `That's your ${limit.perDay} new people for today` : TITLES[tab](event)}</h2>
      <p>
        {held > 0 ? (
          <>
            <span className="cl-num">{held}</span> more {held === 1 ? "person is" : "people are"} waiting. They show up tomorrow, or all at once on the night of the party.{" "}
          </>
        ) : tab === "same" ? (
          "New people appear here when they join the guest list. People you passed come back after 3 days. "
        ) : (
          "New people appear here as they choose their nights. People you passed come back after 3 days. "
        )}
        {elsewhere.length > 0 && (
          <>
            Until then, there {elsewhere[0][0] === 1 ? "is" : "are"}{" "}
            {elsewhere.map(([count, text], index) => (
              <span key={text}>{index > 0 && " and "}<span className="cl-num">{count}</span> {text}</span>
            ))}.
          </>
        )}
      </p>
      <div className="cl-row">
        {others.map((id, index) => (
          <button key={id} type="button" className={index === 0 ? "cl-primary" : "cl-ghost"} onClick={() => onTab(id)}>Switch to {TAB_LABELS[id]}</button>
        ))}
      </div>
      {parties.length > 0 && (
        <div className="cl-otherparties">
          <span className="cl-otherlabel">Your other parties</span>
          <div className="cl-row">
            {parties.map((night) => (
              <button key={night.id} type="button" className="cl-ghost cl-party" onClick={() => onEvent(night.id)}>
                {night.name}<span className="cl-num">{night.dateLabel}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="cl-links">
        <button type="button" className="cl-link" onClick={onPassed}><History size={14} aria-hidden="true" />See people you passed</button>
        <InviteButton event={event} />
      </div>
      {onResetDemo && (
        <button type="button" className="cl-link cl-demo" onClick={onResetDemo}>
          <RotateCcw size={14} aria-hidden="true" />Reset demo swipes<span className="cl-num">Testing only</span>
        </button>
      )}
    </section>
  );
}

export function MessageStage({ title, text, action }) {
  return (
    <section className="cl-empty">
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="cl-row">
        {action.href ? <Link href={action.href} className="cl-primary">{action.label}</Link> : <button type="button" className="cl-primary" onClick={action.run}>{action.label}</button>}
      </div>
    </section>
  );
}
