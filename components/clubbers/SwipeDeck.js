"use client";

import { useEffect, useRef } from "react";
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
  const { data, status, load, selected, tab, setTab, deck, current, counts, swipe, onKeyDown, setViewing, viewing, match, direction, returned } = state;
  const stageRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const pull = useMotionValue(0);
  // The top card's swipe and scroll controls (see DiscoverDeck).
  const controls = useRef(null);

  // Keyboard swiping works as soon as the page is ready.
  useEffect(() => {
    if (status === "ready" && active && document.activeElement === document.body) stageRef.current?.focus({ preventScroll: true });
  }, [status, active]);

  // Left and right swipe (see useDeck). Up and down scroll the profile, and
  // Enter on the page itself opens the profile. There is no undo: a choice
  // stands (People you passed is the way back).
  const keys = (event) => {
    if (viewing || match || event.altKey || event.ctrlKey || event.metaKey || event.target.closest("input, textarea, select, [role='dialog'], .cl-menu")) return onKeyDown(event);
    const way = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (way && current) {
      event.preventDefault();
      controls.current?.scrollBy(way);
    } else if (event.key === "Enter" && event.target === stageRef.current && current) {
      event.preventDefault();
      setViewing(current);
    } else {
      onKeyDown(event);
    }
  };

  // A wheel or trackpad anywhere on the page scrolls the person's profile, so
  // the whole window feels like one page while the columns beside it stay put.
  const wheel = (event) => {
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    if (event.target.closest(".dx-scroll, .cl-menu, [role='dialog']")) return;
    controls.current?.scrollPixels(event.deltaY * (event.deltaMode === 1 ? 32 : 1));
  };

  return (
    <main ref={stageRef} onWheel={wheel} tabIndex={0} className="cl-main dx-main" inert={!active} aria-busy={status === "loading"} aria-label="Discover. Left arrow to pass, right arrow to vibe, up and down to scroll the profile, Enter for the full profile." onKeyDown={keys}>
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
            {!current && <EmptyStage tab={tab} event={selected} events={data?.events} counts={counts} seen={deck.seen} limit={data?.limit} onTab={setTab} onEvent={(id) => load(id)} onPassed={() => state.setPassedOpen(true)} onResetDemo={data?.demo ? state.resetDemo : null} />}
            {/* Stays mounted when the last card goes, so it can finish its flight. */}
            <div className="dx" data-empty={!current}>
              <section aria-label="Cards" className="dx-play">
                <div className="dx-slot">
                  <DiscoverDeck
                    key={`${selected.id}-${tab}`}
                    people={deck.queue.slice(0, 3)}
                    direction={direction}
                    returned={returned}
                    controls={controls}
                    onSwipe={swipe}
                    onOpen={setViewing}
                    pull={pull}
                    reducedMotion={reducedMotion}
                  />
                  {/* Beside the card: how far down the profile you are (see ProfileTiles). */}
                  {current && <span className="dx-scrollbar" aria-hidden="true" hidden><span /></span>}
                </div>
                {current && <DiscoverActions pull={pull} onPass={() => swipe(-1)} onVibe={() => swipe(1)} />}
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
