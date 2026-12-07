// What a pass means, and how a deck is ordered once some people have been
// seen. Pure functions, so the rules can be tested without a database.
//
// - A pass counts for the party it was made on (all of its tabs). A pass made
//   on the City tab also hides that person from City for every party in that
//   city. Elsewhere they show up as usual.
// - After COOLDOWN_DAYS a passed person comes back, at the back of the line,
//   marked "You passed before".
// - If they add a photo or prompt after the pass, they come back straight
//   away, after the new people, marked "New photo" / "New prompt".
// - New people (never swiped) are limited to DAILY_NEW a day, except on the
//   night of the party being browsed.

export const COOLDOWN_DAYS = 3;
export const DAILY_NEW = 20;
const DAY = 86_400_000;
// Passes kept per person: enough for a few parties.
export const PASSES_KEPT = 20;

const cityKey = (city) => String(city || "").trim().toLowerCase();

// The pass entry to save for a pass made while browsing `event` on `tab`.
export function passEntry({ event, tab, at = new Date() }) {
  return {
    eventId: Number.isFinite(event?.id) ? event.id : null,
    eventName: String(event?.name || "").slice(0, 140),
    city: tab === "city" ? cityKey(event?.city) : "",
    at,
  };
}

// The latest pass that applies to this view, or null. A pass with no party
// (older records, or an unvibe) applies everywhere.
export function passFor({ passes = [], selected, tab }) {
  let latest = null;
  for (const pass of passes) {
    const applies =
      pass.eventId == null && !pass.city
        ? true
        : pass.eventId === selected.id || (tab === "city" && pass.city && pass.city === cityKey(selected.city));
    if (applies && (!latest || new Date(pass.at) > new Date(latest.at))) latest = pass;
  }
  return latest;
}

/**
 * Where one person stands in one tab:
 * - "new": never swiped
 * - "seen": swiped somewhere else, not passed here (shown as usual)
 * - "changed": passed here, but their profile changed since
 * - "again": passed here, cooldown over
 * - "hidden": passed here recently, or vibed
 * record: { decision, passes } or undefined. change: { at, kind } or undefined.
 */
export function standing({ record, change, selected, tab, now }) {
  if (!record) return "new";
  if (record.decision === "like") return "hidden";
  const legacy = !record.passes?.length && record.decision === "pass";
  const pass = legacy ? { eventId: null, city: "", at: record.updatedAt || 0 } : passFor({ passes: record.passes, selected, tab });
  if (!pass) return "seen";
  const at = new Date(pass.at).getTime();
  if (change?.at && new Date(change.at).getTime() > at) return "changed";
  return now - at >= COOLDOWN_DAYS * DAY ? "again" : "hidden";
}

const GROUP = { new: 0, seen: 0, changed: 1, again: 2 };
const LABEL = { changed: { photo: "New photo", prompt: "New prompt" }, again: "You passed before" };

/**
 * Applies the pass rules to decks that are already sorted by buildDeck.
 * records: Map id -> swipe record. changes: Map id -> { at, kind }.
 * newLeft: how many never-seen people may still be shown today (null = no limit).
 * Returns { decks, held }: held is how many new people wait for tomorrow.
 * New people are let in the same across tabs, so switching tab cannot get
 * round the limit: Same party first, then Interests, then City.
 */
export function arrangeDecks({ decks, records, changes, selected, now, newLeft = null }) {
  const allowed = new Set();
  const waiting = new Set();
  for (const tab of ["same", "interests", "city"]) {
    for (const card of decks[tab] || []) {
      if (records.has(card.id) || allowed.has(card.id) || waiting.has(card.id)) continue;
      if (newLeft == null || allowed.size < newLeft) allowed.add(card.id);
      else waiting.add(card.id);
    }
  }

  const out = {};
  for (const [tab, cards] of Object.entries(decks)) {
    out[tab] = cards
      .map((card, order) => {
        const state = standing({ record: records.get(card.id), change: changes.get(card.id), selected, tab, now });
        if (state === "hidden" || (state === "new" && !allowed.has(card.id))) return null;
        const seenBefore = state === "changed" || state === "again" ? state : null;
        const label = state === "changed" ? LABEL.changed[changes.get(card.id)?.kind] || "New photo" : state === "again" ? LABEL.again : "";
        return { card: { ...card, seenBefore, seenLabel: label }, group: GROUP[state], order };
      })
      .filter(Boolean)
      .sort((a, b) => a.group - b.group || a.order - b.order)
      .map((item) => item.card);
  }
  return { decks: out, held: waiting.size };
}
