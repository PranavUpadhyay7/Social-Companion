"use client";

// The swipe deck for one of my nights: loading, optimistic swipes, block
// and arrow keys. The event stage and the command centre both run on it.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { todayISO } from "@/lib/eventDates";
import { TABS } from "@/lib/deck.mjs";

const emptyDeck = () => ({ queue: [], seen: [] });
const toDecks = (decks) => Object.fromEntries(TABS.map((id) => [id, { queue: decks?.[id] || [], seen: [] }]));

// Moves one person between "still to see" and "already swiped".
function move(decks, tab, id, from, to) {
  const deck = decks[tab] || emptyDeck();
  const person = deck[from].find((item) => item.id === id);
  if (!person) return decks;
  const rest = deck[from].filter((item) => item.id !== id);
  const target = to === "queue" ? [person, ...deck[to]] : [...deck[to], person];
  return { ...decks, [tab]: { ...deck, [from]: rest, [to]: target } };
}

export async function blockProfile(id) {
  const response = await fetch("/api/blocks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ profileId: id }) });
  return response.ok;
}

// A message that clears itself.
export function useToast() {
  const [error, setError] = useState("");
  useEffect(() => {
    if (!error) return undefined;
    const timer = setTimeout(() => setError(""), 6000);
    return () => clearTimeout(timer);
  }, [error]);
  return [error, setError];
}

// "Vibe sent": the person I just vibed who hasn't vibed back yet. Clears itself.
export function useSent() {
  const [sent, setSent] = useState(null);
  useEffect(() => {
    if (!sent) return undefined;
    const timer = setTimeout(() => setSent(null), 3200);
    return () => clearTimeout(timer);
  }, [sent]);
  return [sent, setSent];
}

// "saving" is shared by every view: saves run one after another, so a reload
// never misses one.
export function useDeck({ active, saving, initialEventId, onEvent, onSwipeSave }) {
  const [data, setData] = useState(null);
  const [decks, setDecks] = useState(() => toDecks());
  const [tab, setTab] = useState("same");
  const [status, setStatus] = useState("loading");
  const [error, setError] = useToast();
  const [sent, setSent] = useSent();
  const [match, setMatch] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [direction, setDirection] = useState(1);
  // A card that came back, and the side it left from.
  const [returned, setReturned] = useState(null);
  // The list of people you passed (PassedPanel).
  const [passedOpen, setPassedOpen] = useState(false);
  const request = useRef(0);
  const eventRef = useRef(initialEventId);
  const report = useRef(onEvent);
  report.current = onEvent;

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
      report.current?.(payload.selectedEventId);
      setData(payload);
      setDecks(toDecks(payload.decks));
      setStatus("ready");
    } catch {
      if (mine !== request.current) return;
      setStatus("failed");
    }
  }, [saving]);

  useEffect(() => {
    load();
    const refresh = () => load();
    const openParty = (event) => load(event.detail);
    window.addEventListener("scenemates:matches-updated", refresh);
    window.addEventListener("scenemates:open-party", openParty);
    return () => {
      request.current += 1;
      window.removeEventListener("scenemates:matches-updated", refresh);
      window.removeEventListener("scenemates:open-party", openParty);
    };
  }, [load]);

  // Leaving Discover through the rail closes an open profile.
  useEffect(() => {
    if (!active) setViewing(null);
  }, [active]);

  const selected = useMemo(() => {
    const found = data?.events.find((event) => event.id === data.selectedEventId);
    return found ? { ...found, isTonight: found.dateISO === todayISO() } : null;
  }, [data]);
  // A person can be in City and another tab; once swiped in one, they leave both.
  const swiped = new Set(Object.values(decks).flatMap((item) => item.seen.map((person) => person.id)));
  const waiting = (id) => decks[id].queue.filter((person) => !swiped.has(person.id));
  const deck = { queue: waiting(tab), seen: decks[tab].seen };
  const current = deck.queue[0];
  const counts = Object.fromEntries(TABS.map((id) => [id, waiting(id).length]));
  const ready = status === "ready";

  const swipe = useCallback(
    (way, person = current, from = tab) => {
      if (!ready || !person || match) return;
      const id = person.id;
      setDirection(way);
      setReturned(null);
      setViewing(null);
      setDecks((value) => move(value, from, id, "queue", "seen"));
      saving.current = saving.current.then(async () => {
        const result = await onSwipeSave(person, way > 0 ? "like" : "pass", selected, from);
        if (!result.ok) {
          // The save failed: put the card back.
          setReturned({ id, way });
          setDecks((value) => move(value, from, id, "seen", "queue"));
          setError(result.error);
        } else if (result.conversation) {
          setMatch({ person, conversation: result.conversation });
        } else if (way > 0) {
          setSent(person);
        }
      });
    },
    [current, match, onSwipeSave, ready, saving, selected, setError, setSent, tab],
  );

  const block = async (person) => {
    if (!(await blockProfile(person.id))) {
      setError("That profile could not be blocked.");
      return;
    }
    setViewing(null);
    await load();
  };

  // A vibe from the Passed list. Closing the list reloads the deck if anyone
  // was vibed, so they leave it.
  const vibePassed = (person) => onSwipeSave(person, "like", { name: person.eventName || selected?.name });
  const closePassed = (changed) => {
    setPassedOpen(false);
    if (changed) load();
  };

  // Testing only: forget my swipes on demo people and load them all again.
  const resetDemo = async () => {
    await saving.current;
    const response = await fetch("/api/clubbers/demo-reset", { method: "DELETE" });
    if (!response.ok) {
      setError("Demo swipes could not be reset.");
      return;
    }
    await load();
  };

  // Arrow keys swipe, but only while focus is on the stage itself.
  const onKeyDown = (event) => {
    if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || viewing || match || passedOpen) return;
    if (event.target.closest("input, textarea, select, [role='tablist'], [role='listbox'], [role='dialog'], .cl-menu")) return;
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    swipe(event.key === "ArrowRight" ? 1 : -1);
  };

  return { data, status, error, sent, load, selected, tab, setTab, deck, current, counts, ready, swipe, block, onKeyDown, match, setMatch, viewing, setViewing, direction, returned, passedOpen, setPassedOpen, vibePassed, closePassed, resetDemo };
}
