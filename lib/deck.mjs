// Who appears in the Clubbers deck, in which tab, in what order, and why.
// Pure functions, so the rules can be tested without a database.

export const TABS = ["same", "interests", "city"];

// Genre names that keep their capital letter in the middle of a sentence.
const PROPER = /^(afro|uk|bollywood|hindi|punjabi|latin|desi|k-pop)\b/i;

function phrase(genre) {
  if (PROPER.test(genre) || /^[A-Z&]{2,}/.test(genre)) return genre;
  return genre.charAt(0).toLowerCase() + genre.slice(1);
}

// Genres listed on a profile, from both places they can be stored.
export function genresOf(profile) {
  const listed = [...(profile.music || []), ...String(profile.partyGenres || "").split(",")];
  const seen = new Map();
  for (const entry of listed) {
    const value = String(entry || "").trim();
    if (value && !seen.has(value.toLowerCase())) seen.set(value.toLowerCase(), value);
  }
  return [...seen.values()];
}

export function sharedGenres(viewer, person) {
  const mine = new Set(genresOf(viewer).map((genre) => genre.toLowerCase()));
  return genresOf(person).filter((genre) => mine.has(genre.toLowerCase()));
}

// "10:00 PM - 4:00 AM" becomes "22:00". Free text we cannot read is kept.
export function startTime(time) {
  const text = String(time || "").trim();
  const match = text.match(/^(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m\.?/i);
  if (match) {
    const hour = (Number(match[1]) % 12) + (match[3].toLowerCase() === "p" ? 12 : 0);
    return `${String(hour).padStart(2, "0")}:${match[2] || "00"}`;
  }
  const clock = text.match(/^(\d{1,2}):(\d{2})/);
  return clock ? `${clock[1].padStart(2, "0")}:${clock[2]}` : text;
}

// "SAT 05 DEC"
export function nightDate(dateISO) {
  const date = new Date(`${dateISO}T12:00:00Z`);
  const part = (options) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(date);
  return `${part({ weekday: "short" })} ${part({ day: "2-digit" })} ${part({ month: "short" })}`.toUpperCase();
}

// "she/her" gives "Why you're seeing her" and "Her nights"; anything else is "them".
export function pronounWords(pronouns) {
  const first = String(pronouns || "").trim().toLowerCase().split(/[\s/,]+/)[0];
  if (first === "she") return { them: "her", their: "Her" };
  if (first === "he") return { them: "him", their: "His" };
  return { them: "them", their: "Their" };
}

// Seconds as "0:08"; empty when the length is unknown.
export function clipLength(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  const whole = Math.max(1, Math.round(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

export function shortVenue(venue) {
  return String(venue || "").split(",")[0].trim();
}

// The viewer's upcoming nights: Going first, then Interested, soonest first.
export function viewerNights(events, eventsById, today) {
  return events
    .map((entry) => ({ ...eventsById.get(entry.eventId), status: entry.status }))
    .filter((night) => night.id && night.dateISO >= today)
    .sort(
      (a, b) =>
        Number(b.status === "going") - Number(a.status === "going") ||
        a.dateISO.localeCompare(b.dateISO) ||
        startTime(a.time).localeCompare(startTime(b.time)) ||
        a.id - b.id,
    );
}

function sameCity(a, b) {
  return String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();
}

// Each person lands in at most one tab: the first that applies.
function placeOf({ person, selected, mine, eventsById, today }) {
  const theirs = new Map(person.events.map((entry) => [entry.eventId, entry.status]));
  if (theirs.get(selected.id) === "going") return { tab: "same", event: selected, status: "going" };

  const overlap = person.events
    .map((entry) => ({ event: eventsById.get(entry.eventId), status: entry.status }))
    .filter(({ event }) => event && event.dateISO >= today && mine.has(event.id))
    .sort(
      (a, b) =>
        Number(b.event.id === selected.id) - Number(a.event.id === selected.id) ||
        Number(b.status === "going") - Number(a.status === "going") ||
        a.event.dateISO.localeCompare(b.event.dateISO),
    );
  if (overlap.length) return { tab: "interests", ...overlap[0], overlap };

  const elsewhere = person.events
    .map((entry) => ({ event: eventsById.get(entry.eventId), status: entry.status }))
    .find(({ event, status }) => status === "going" && event && event.dateISO === selected.dateISO && sameCity(event.city, selected.city));
  return elsewhere ? { tab: "city", ...elsewhere } : null;
}

// The one line on the card, and the longer list for the profile.
export function explain({ place, selected, mine, genres, mutualCount, today }) {
  const { tab, event, status, overlap = [] } = place;
  const myStatus = mine.get(event.id);
  const when = event.dateISO === today ? "tonight" : "that night";
  const name = event.name;
  const bothGoing = status === "going" && myStatus === "going";
  const bothInterested = status === "interested" && myStatus === "interested";

  let lead;
  let detail;
  if (tab === "city") {
    const venue = shortVenue(event.venue);
    lead = `Going to ${name}${venue ? ` at ${venue}` : ""} ${when}`;
    detail = `Going to ${name} ${when}, also in ${selected.city}`;
  } else if (bothGoing) {
    lead = `Both going to ${name}`;
    detail = `You're both going to ${name}${event.dateISO === today ? " tonight" : ""}`;
  } else if (bothInterested) {
    const others = overlap.filter((item) => item.event.id !== event.id && item.status === "interested" && mine.get(item.event.id) === "interested");
    lead = others.length ? `Both interested in ${name} and ${others[0].event.name}` : `Both interested in ${name}`;
    detail = `You're both interested in ${others.length ? `${name} and ${others[0].event.name}` : name}`;
  } else if (status === "going") {
    lead = `Going to ${name} · you're interested`;
    detail = `They're going to ${name} and you're interested`;
  } else {
    lead = `Interested in ${name} · you're going`;
    detail = `You're going to ${name} and they're interested`;
  }

  const mutual = mutualCount ? `${mutualCount} mutual ${mutualCount === 1 ? "vibe" : "vibes"}` : "";
  const likes = genres.length ? `both like ${phrase(genres[0])}` : "";
  const reason = bothGoing && tab === "same" && mutual ? `Both going · ${mutual}` : [lead, likes || mutual].filter(Boolean).join(" · ");

  const reasons = [detail];
  if (genres.length) reasons.push(`You both like ${genres.slice(0, 3).map(phrase).join(", ").replace(/, ([^,]*)$/, " and $1")}`);
  if (mutual) reasons.push(mutual);
  return { reason, reasons };
}

/**
 * viewer: { music, partyGenres, events: [{ eventId, status }] }
 * people: [{ id, name, music, partyGenres, events, mutualCount, distanceKm }]
 * Returns the three tabs in order. People with no real link are left out.
 */
export function buildDeck({ viewer, people, selectedId, eventsById, today }) {
  const decks = { same: [], interests: [], city: [] };
  const selected = eventsById.get(selectedId);
  if (!selected) return decks;
  const mine = new Map(viewer.events.map((entry) => [entry.eventId, entry.status]));

  for (const person of people) {
    const place = placeOf({ person, selected, mine, eventsById, today });
    if (!place) continue;
    const genres = sharedGenres(viewer, person);
    const mutualCount = person.mutualCount || 0;
    decks[place.tab].push({
      ...person,
      sharedMusic: genres,
      goingToo: place.status === "going" && mine.get(place.event.id) === "going",
      status: place.status,
      matchEventId: place.event.id,
      ...explain({ place, selected, mine, genres, mutualCount, today }),
    });
  }

  for (const tab of TABS) {
    decks[tab].sort(
      (a, b) =>
        Number(b.goingToo) - Number(a.goingToo) ||
        b.sharedMusic.length - a.sharedMusic.length ||
        (b.mutualCount || 0) - (a.mutualCount || 0) ||
        (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) ||
        String(a.name).localeCompare(String(b.name)),
    );
  }
  return decks;
}
