import Link from "next/link";
import { PersonPhoto } from "./ClubberCard";
import { TAB_LABELS } from "./EventHeader";
import { UndoIcon, CloseIcon, HeartIcon } from "./icons";

export function Actions({ onUndo, onPass, onVibe, canUndo, disabled }) {
  return (
    <>
      <button type="button" className="cl-undo" aria-label="Undo last swipe" disabled={!canUndo} onClick={onUndo}><UndoIcon /></button>
      <button type="button" className="cl-pass" disabled={disabled} onClick={onPass}><CloseIcon />Pass</button>
      <button type="button" className="cl-vibe" disabled={disabled} onClick={onVibe}><HeartIcon size={18} stroke={1.8} />Vibe</button>
    </>
  );
}

export function KeyHints() {
  return (
    <div className="cl-hints">
      <span><span className="cl-num cl-key">←</span> Pass</span>
      <span><span className="cl-num cl-key">→</span> Vibe</span>
      <span><span className="cl-num cl-key">Esc</span> Close</span>
    </div>
  );
}

export function LoadingStage({ eventName }) {
  return (
    <>
      <div className="cl-stage" aria-label="Loading people">
        <div className="cl-cards">
          <div className="cl-peek cl-pulse" />
          <div className="cl-slot">
            <div className="cl-card">
              <div className="cl-pulse absolute inset-0 bg-skeleton" />
              <div className="cl-bars"><span className="!bg-line" /><span className="!bg-line" /><span className="!bg-line" /></div>
              <div className="absolute inset-x-6 bottom-6 flex flex-col gap-3">
                <span className="cl-pulse h-[26px] w-[55%] rounded-lg bg-line" />
                <span className="cl-pulse h-3.5 w-[38%] rounded-md bg-line" />
                <span className="cl-pulse h-3.5 w-[80%] rounded-md bg-line" />
              </div>
            </div>
          </div>
          <div className="cl-peek cl-pulse" />
        </div>
        <div className="cl-actions"><Actions disabled canUndo={false} /></div>
      </div>
      <p role="status" className="cl-status">Finding people {eventName ? `going to ${eventName}` : "for your nights"}</p>
    </>
  );
}

const TITLES = {
  same: (event) => `You've seen everyone going to ${event.name}`,
  interests: () => "You've seen everyone interested in your nights",
  city: (event) => `You've seen everyone out in ${event.city} ${event.isTonight ? "tonight" : "that night"}`,
};

export function EmptyStage({ tab, event, counts, seen, onTab, canUndo, onUndo }) {
  const others = Object.keys(TAB_LABELS).filter((id) => id !== tab);
  const elsewhere = [
    others.includes("same") && counts.same > 0 && [counts.same, `going to ${event.name}`],
    others.includes("interests") && counts.interests > 0 && [counts.interests, "interested in your nights"],
    others.includes("city") && counts.city > 0 && [counts.city, "out in the city"],
  ].filter(Boolean);

  return (
    <section className="cl-empty">
      <div className="cl-tiles" aria-hidden="true">
        {seen.slice(-2).map((person) => <div key={person.id} className="cl-tile"><PersonPhoto src={person.image} sizes="72px" /></div>)}
        <div className="cl-tile cl-tile-blank" />
      </div>
      <h2>{TITLES[tab](event)}</h2>
      <p>
        {tab === "same" ? "New people appear here when they join the guest list. " : "New people appear here as they choose their nights. "}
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
      {canUndo && <button type="button" className="cl-link" onClick={onUndo}>Undo last pass</button>}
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
