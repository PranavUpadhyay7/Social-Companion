"use client";

// The parties of one city on one night, for the wall and the lineup.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { blockProfile, useSent, useToast } from "./useDeck";

export function useLineup({ active, saving, initialEventId, onEvent, onSwipeSave }) {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("loading");
  const [eventId, setEventId] = useState(initialEventId);
  const [matched, setMatched] = useState(() => new Set());
  const [error, setError] = useToast();
  const [sent, setSent] = useSent();
  const [match, setMatch] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [direction, setDirection] = useState(1);
  const request = useRef(0);
  const eventRef = useRef(initialEventId);
  const report = useRef(onEvent);
  report.current = onEvent;

  const load = useCallback(async () => {
    const mine = ++request.current;
    setStatus("loading");
    try {
      await saving.current;
      const response = await fetch(`/api/clubbers/lineup${eventRef.current ? `?eventId=${eventRef.current}` : ""}`, { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error);
      if (mine !== request.current) return;
      eventRef.current = payload.selectedEventId;
      setEventId(payload.selectedEventId);
      report.current?.(payload.selectedEventId);
      setData(payload);
      setMatched(new Set());
      setStatus("ready");
    } catch {
      if (mine === request.current) setStatus("failed");
    }
  }, [saving]);

  useEffect(() => {
    load();
    // A party card in a chat: show that party.
    const openParty = (event) => {
      eventRef.current = event.detail;
      load();
    };
    window.addEventListener("scenemates:matches-updated", load);
    window.addEventListener("scenemates:open-party", openParty);
    return () => {
      request.current += 1;
      window.removeEventListener("scenemates:matches-updated", load);
      window.removeEventListener("scenemates:open-party", openParty);
    };
  }, [load]);

  useEffect(() => {
    if (!active) setViewing(null);
  }, [active]);

  // Each party with its people filled in. Someone I just matched with drops out.
  const parties = useMemo(
    () =>
      (data?.parties || []).map((party) => {
        const people = party.attendees.filter((item) => !matched.has(item.id)).map((item) => ({ ...data.people[item.id], ...item }));
        const going = people.filter((person) => person.status === "going").length;
        return { ...party, isTonight: data.isTonight, people, going, interested: people.length - going };
      }),
    [data, matched],
  );
  const total = new Set(parties.flatMap((party) => party.people.filter((person) => person.status === "going").map((person) => person.id))).size;
  const party = parties.find((item) => item.id === eventId) || parties[0] || null;

  const select = (id) => {
    eventRef.current = id;
    setEventId(id);
    report.current?.(id);
  };

  const setSwiped = (id, value) => setData((current) => ({ ...current, people: { ...current.people, [id]: { ...current.people[id], swiped: value } } }));

  const swipe = (way, person) => {
    if (status !== "ready" || !person || !party || match) return;
    const before = person.swiped;
    setDirection(way);
    setViewing(null);
    setSwiped(person.id, way > 0 ? "like" : "pass");
    saving.current = saving.current.then(async () => {
      const result = await onSwipeSave(person, way > 0 ? "like" : "pass", party);
      if (!result.ok) {
        setSwiped(person.id, before);
        setError(result.error);
      } else if (result.conversation) {
        setMatched((current) => new Set(current).add(person.id));
        setMatch({ person, conversation: result.conversation });
      } else if (way > 0) {
        setSent(person);
      }
    });
  };

  const block = async (person) => {
    if (!(await blockProfile(person.id))) {
      setError("That profile could not be blocked.");
      return;
    }
    setViewing(null);
    await load();
  };

  return { data, status, error, sent, load, parties, party, total, select, swipe, block, match, setMatch, viewing, setViewing, direction };
}
