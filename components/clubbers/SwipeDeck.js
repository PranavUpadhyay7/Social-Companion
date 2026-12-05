"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { todayISO } from "@/lib/eventDates";
import ClubberCard, { PersonPhoto } from "./ClubberCard";
import ClubberProfileModal from "./ClubberProfileModal";
import EventHeader, { TAB_LABELS } from "./EventHeader";
import MatchModal from "./MatchModal";
import { Actions, EmptyStage, KeyHints, LoadingStage, MessageStage } from "./StageStates";

const emptyDeck = () => ({ queue: [], seen: [] });
const toDecks = (decks) => Object.fromEntries(["same", "interests", "city"].map((id) => [id, { queue: decks?.[id] || [], seen: [] }]));

// Moves one person between "still to see" and "already swiped".
function move(decks, tab, id, from, to) {
  const deck = decks[tab] || emptyDeck();
  const person = deck[from].find((item) => item.id === id);
  if (!person) return decks;
  const rest = deck[from].filter((item) => item.id !== id);
  const target = to === "queue" ? [person, ...deck[to]] : [...deck[to], person];
  return { ...decks, [tab]: { ...deck, [from]: rest, [to]: target } };
}

export default function SwipeDeck({ active, onSwipeSave, onUndoSave, onMessage }) {
  const [data, setData] = useState(null);
  const [decks, setDecks] = useState(() => toDecks());
  const [tab, setTab] = useState("same");
  const [history, setHistory] = useState([]);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState("");
  const [match, setMatch] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [direction, setDirection] = useState(1);
  const reducedMotion = useReducedMotion();
  const stageRef = useRef(null);
  const request = useRef(0);
  const eventRef = useRef(null);
  // Saves run one after another, so an undo can never overtake its swipe.
  const saving = useRef(Promise.resolve());

  const load = useCallback(async (eventId = eventRef.current) => {
    const mine = ++request.current;
    setStatus("loading");
    try {
      await saving.current;
      const response = await fetch(`/api/clubbers/discover${eventId ? `?eventId=${eventId}` : ""}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      if (mine !== request.current) return;
      eventRef.current = payload.selectedEventId;
      setData(payload);
      setDecks(toDecks(payload.decks));
      setHistory([]);
      setStatus("ready");
    } catch (failure) {
      if (mine !== request.current) return;
      setError(failure.message || "Clubber profiles could not be loaded.");
      setStatus("failed");
    }
  }, []);

  useEffect(() => {
    load();
    const refresh = () => load();
    window.addEventListener("scenemates:matches-updated", refresh);
    return () => window.removeEventListener("scenemates:matches-updated", refresh);
  }, [load]);

  // Keyboard swiping works as soon as the page is ready.
  useEffect(() => {
    if (status === "ready" && active && document.activeElement === document.body) stageRef.current?.focus({ preventScroll: true });
  }, [status, active]);

  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(""), 6000);
    return () => clearTimeout(timer);
  }, [error]);

  // Leaving Discover through the rail closes an open profile.
  useEffect(() => {
    if (!active) setViewing(null);
  }, [active]);

  const found = data?.events.find((event) => event.id === data.selectedEventId);
  const selected = found ? { ...found, isTonight: found.dateISO === todayISO() } : null;
  const deck = decks[tab];
  const current = deck.queue[0];
  const counts = Object.fromEntries(Object.entries(decks).map(([id, item]) => [id, item.queue.length]));
  const ready = status === "ready";

  const swipe = useCallback(
    (way, person = current, from = tab) => {
      if (!ready || !person || match) return;
      const id = person.id;
      setDirection(way);
      setViewing(null);
      setDecks((value) => move(value, from, id, "queue", "seen"));
      setHistory((value) => [...value, { tab: from, id }]);
      saving.current = saving.current.then(async () => {
        const result = await onSwipeSave(person, way > 0 ? "like" : "pass", selected?.name);
        if (!result.ok) {
          // The save failed: put the card back.
          setDecks((value) => move(value, from, id, "seen", "queue"));
          setHistory((value) => value.filter((item) => item.id !== id));
          setError(result.error);
        } else if (result.conversation) {
          setHistory((value) => value.filter((item) => item.id !== id));
          setMatch({ person, conversation: result.conversation });
        }
      });
    },
    [current, match, onSwipeSave, ready, selected?.name, tab],
  );

  const undo = () => {
    const last = history.at(-1);
    if (!ready || !last || match) return;
    setTab(last.tab);
    setDecks((value) => move(value, last.tab, last.id, "seen", "queue"));
    setHistory((value) => value.slice(0, -1));
    saving.current = saving.current.then(async () => {
      const result = await onUndoSave(last.id);
      if (!result.ok) {
        setDecks((value) => move(value, last.tab, last.id, "queue", "seen"));
        setError(result.error);
      }
    });
  };

  const block = async (person) => {
    const response = await fetch("/api/blocks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ profileId: person.id }) });
    if (!response.ok) {
      setError("That profile could not be blocked.");
      return;
    }
    setViewing(null);
    await load();
  };

  // Arrow keys swipe, but only while focus is on the stage itself.
  const onKeyDown = (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || viewing || match) return;
    if (event.target.closest("input, textarea, select, [role='tablist'], [role='dialog'], .cl-menu")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    swipe(event.key === "ArrowRight" ? 1 : -1);
  };

  const buttons = <Actions onUndo={undo} onPass={() => swipe(-1)} onVibe={() => swipe(1)} canUndo={history.length > 0} disabled={!current} />;

  return (
    <main ref={stageRef} tabIndex={0} className="cl-main" inert={!active} aria-busy={status === "loading"} aria-label="Clubbers. Left arrow to pass, right arrow to vibe, Escape to close." onKeyDown={onKeyDown}>
      <EventHeader
        events={data?.events || []}
        selected={selected}
        onSelect={(id) => load(id)}
        tab={tab}
        counts={counts}
        onTab={setTab}
        loading={status === "loading"}
      />

      {status === "loading" ? (
        <LoadingStage eventName={selected?.name} />
      ) : status === "failed" ? (
        <MessageStage title="People couldn't be loaded" text="Check your connection and try again." action={{ label: "Try again", run: () => load() }} />
      ) : !selected ? (
        <MessageStage title="Pick a party first" text="Mark a party as Interested, or get on its guest list, and the people connected to it show up here." action={{ label: "Browse events", href: "/events" }} />
      ) : !current ? (
        <EmptyStage tab={tab} event={selected} counts={counts} seen={deck.seen} onTab={setTab} canUndo={history.length > 0} onUndo={undo} />
      ) : (
        <>
          <div className="cl-stage">
            <section aria-label="Cards" className="cl-cards">
              <div className="cl-peek" aria-hidden="true">{deck.seen.length > 0 && <PersonPhoto src={deck.seen.at(-1).image} sizes="258px" />}</div>
              <div className="cl-slot">
                <AnimatePresence initial={false} custom={direction}>
                  <motion.div
                    key={`${tab}-${current.id}`}
                    className="absolute inset-0"
                    custom={direction}
                    variants={{ enter: { opacity: 0 }, show: { opacity: 1, x: 0 }, leave: (way) => (reducedMotion ? { opacity: 0 } : { opacity: 0, x: way * 220 }) }}
                    initial="enter"
                    animate="show"
                    exit="leave"
                    transition={{ duration: reducedMotion ? 0 : 0.25, ease: "easeOut" }}
                  >
                    <ClubberCard person={current} onSwipe={swipe} onOpen={setViewing} reducedMotion={reducedMotion} />
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="cl-peek" aria-hidden="true">{deck.queue[1] && <PersonPhoto src={deck.queue[1].image} sizes="258px" />}</div>
            </section>
            <div className="cl-actions">{buttons}</div>
          </div>
          <KeyHints />
        </>
      )}

      {error && status === "ready" && <p role="alert" className="cl-toast">{error}</p>}

      <ClubberProfileModal
        person={viewing}
        event={selected}
        position={{ at: deck.seen.length + 1, of: deck.seen.length + deck.queue.length, tab: TAB_LABELS[tab] }}
        onClose={() => setViewing(null)}
        onBlock={block}
        onSwipe={(way) => swipe(way, viewing)}
      />
      {match && (
        <MatchModal
          person={match.person}
          event={selected}
          viewerImage={data?.viewer.image}
          onClose={() => setMatch(null)}
          onMessage={() => {
            setMatch(null);
            onMessage(match.conversation.id);
          }}
        />
      )}
    </main>
  );
}
