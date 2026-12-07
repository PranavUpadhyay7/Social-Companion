"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValue, useReducedMotion } from "framer-motion";
import DiscoverDeck, { DiscoverActions } from "./DiscoverDeck";
import DiscoverSide from "./DiscoverSide";
import EventHeader, { TAB_LABELS } from "./EventHeader";
import Overlays from "./Overlays";
import { EmptyStage, LoadingStage, MessageStage } from "./StageStates";
import { useDeck } from "./useDeck";

// The Discover page: a stack of the people for the selected night.
export default function SwipeDeck({ active, viewSwitch, onMessage, ...deckProps }) {
  const state = useDeck({ active, ...deckProps });
  const { data, status, load, selected, tab, setTab, deck, current, counts, history, swipe, undo, onKeyDown, setViewing, viewing, match, direction, returned } = state;
  const stageRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const pull = useMotionValue(0);
  // Which picture of the top person is showing; a new person starts at the first.
  const [picture, setPicture] = useState({ id: null, at: 0 });
  const shown = current && picture.id === current.id ? picture.at : 0;
  const showPicture = (at) => current && setPicture({ id: current.id, at });

  // Keyboard swiping works as soon as the page is ready.
  useEffect(() => {
    if (status === "ready" && active && document.activeElement === document.body) stageRef.current?.focus({ preventScroll: true });
  }, [status, active]);

  // Left and right swipe (see useDeck). Up and down look through pictures, Z or
  // Backspace undoes, and Enter on the page itself opens the profile.
  const keys = (event) => {
    if (viewing || match || event.altKey || event.ctrlKey || event.metaKey || event.target.closest("input, textarea, select, [role='dialog'], .cl-menu")) return onKeyDown(event);
    const way = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (way && current) {
      event.preventDefault();
      showPicture(Math.max(0, Math.min(current.uploads.length - 1, shown + way)));
    } else if ((event.key === "z" || event.key === "Z" || event.key === "Backspace") && !event.repeat) {
      event.preventDefault();
      undo();
    } else if (event.key === "Enter" && event.target === stageRef.current && current) {
      event.preventDefault();
      setViewing(current);
    } else {
      onKeyDown(event);
    }
  };

  return (
    <main ref={stageRef} tabIndex={0} className="cl-main dx-main" inert={!active} aria-busy={status === "loading"} aria-label="Discover. Left arrow to pass, right arrow to vibe, up and down for pictures, Z to undo, Enter for the profile." onKeyDown={keys}>
      <div className="dx-feed">
        <EventHeader
          events={data?.events || []}
          selected={selected}
          onSelect={(id) => load(id)}
          tab={tab}
          counts={counts}
          onTab={setTab}
          loading={status === "loading"}
          viewSwitch={viewSwitch}
        />

        {status === "loading" ? (
          <LoadingStage eventName={selected?.name} />
        ) : status === "failed" ? (
          <MessageStage title="People couldn't be loaded" text="Check your connection and try again." action={{ label: "Try again", run: () => load() }} />
        ) : !selected ? (
          <MessageStage title="Pick a party first" text="Mark a party as Interested, or get on its guest list, and the people connected to it show up here." action={{ label: "Browse events", href: "/events" }} />
        ) : (
          <div className="dx-wrap">
            {!current && <EmptyStage tab={tab} event={selected} counts={counts} seen={deck.seen} onTab={setTab} canUndo={history.length > 0} onUndo={undo} />}
            {/* Stays mounted when the last card goes, so it can finish its flight. */}
            <div className="dx" data-empty={!current}>
              <section aria-label="Cards" className="dx-play">
                <div className="dx-slot">
                  <DiscoverDeck
                    key={`${selected.id}-${tab}`}
                    people={deck.queue.slice(0, 3)}
                    direction={direction}
                    returned={returned}
                    shown={shown}
                    onPhoto={showPicture}
                    onSwipe={swipe}
                    onOpen={setViewing}
                    pull={pull}
                    reducedMotion={reducedMotion}
                  />
                </div>
                {current && <DiscoverActions pull={pull} onUndo={undo} onPass={() => swipe(-1)} onVibe={() => swipe(1)} canUndo={history.length > 0} />}
              </section>
            </div>
          </div>
        )}
      </div>

      <DiscoverSide person={status === "ready" ? current : null} at={deck.seen.length + 1} of={deck.seen.length + deck.queue.length} onOpen={setViewing} reducedMotion={reducedMotion} />

      <Overlays state={state} event={selected} viewerImage={data?.viewer.image} position={{ at: deck.seen.length + 1, of: deck.seen.length + deck.queue.length, tab: TAB_LABELS[tab] }} onMessage={onMessage} />
    </main>
  );
}
