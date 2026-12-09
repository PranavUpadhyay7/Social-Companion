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

// "Tonight", "Tomorrow", a weekday within the week ("Sat"), else "12 Dec".
export function relativeNight(dateISO, today) {
  const days = Math.round((Date.parse(`${dateISO}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86400000);
  const date = new Date(`${dateISO}T12:00:00Z`);
  const part = (options) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(date);
  if (days === 0) return "Tonight";
  if (days === 1) return "Tomorrow";
  if (days > 1 && days < 7) return part({ weekday: "short" });
  return `${Number(part({ day: "numeric" }))} ${part({ month: "short" })}`;
}

/**
 * Someone's upcoming nights as the viewer may see them: only parties the
 * viewer has also marked (myStatus says how), plus the ones in `keep`, the
 * parties they are listed under on the screen being shown. The rest of their
 * plans never leave the server.
 */
export function visibleNights(events, { eventsById, today, mine, keep = [] }) {
  const allowed = new Set([...mine.keys(), ...keep]);
  return events
    .filter((entry) => allowed.has(entry.eventId))
    .map((entry) => {
      const night = eventsById.get(entry.eventId);
      return night && { ...night, status: entry.status, myStatus: mine.get(entry.eventId) || null, when: relativeNight(night.dateISO, today) };
    })
    .filter((night) => night && night.dateISO >= today);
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

// Their upcoming events in the selected party's city, going before interested,
// then soonest first. The selected party itself counts.
function cityEvents({ person, selected, eventsById, today }) {
  return person.events
    .map((entry) => ({ event: eventsById.get(entry.eventId), status: entry.status }))
    .filter(({ event }) => event && event.dateISO >= today && sameCity(event.city, selected.city))
    .sort((a, b) => Number(b.status === "going") - Number(a.status === "going") || a.event.dateISO.localeCompare(b.event.dateISO));
}

// The first tab that applies. Everyone in the city also appears in City, with
// or without plans.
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

  const [elsewhere] = cityEvents({ person, selected, eventsById, today });
  if (elsewhere) return { tab: "city", ...elsewhere };
  return sameCity(person.city, selected.city) ? { tab: "city", event: null, status: null } : null;
}

// The one line on the card, and the longer list for the profile.
export function explain({ place, selected, mine, genres, mutualCount, today, sameArea = false }) {
  const { tab, event, status, overlap = [] } = place;
  const mutual = mutualCount ? `${mutualCount} mutual ${mutualCount === 1 ? "vibe" : "vibes"}` : "";
  const likes = genres.length ? `both like ${phrase(genres[0])}` : "";

  // Lives in the city, nothing planned yet.
  if (!event) {
    const reasons = [`Lives in ${selected.city}, no plans yet`];
    if (genres.length) reasons.push(`You both like ${genres.slice(0, 3).map(phrase).join(", ").replace(/, ([^,]*)$/, " and $1")}`);
    if (mutual) reasons.push(mutual);
    if (sameArea) reasons.push("You're in the same area");
    return { reason: ["No plans yet", likes || mutual || (sameArea && "same area as you")].filter(Boolean).join(" · "), reasons };
  }

  const myStatus = mine.get(event.id);
  const when = event.dateISO === today ? "tonight" : "that night";
  const name = event.name;
  const bothGoing = status === "going" && myStatus === "going";
  const bothInterested = status === "interested" && myStatus === "interested";

  let lead;
  let detail;
  if (!myStatus && status === "interested" && tab !== "city") {
    lead = `Interested in ${name}`;
    detail = `They're interested in ${name}`;
  } else if (tab === "city") {
    const venue = shortVenue(event.venue);
    const day = event.dateISO === today ? "tonight" : event.dateISO === selected.dateISO ? "that night" : `on ${nightDate(event.dateISO)}`;
    const verb = status === "going" ? "Going to" : "Interested in";
    lead = `${verb} ${name}${venue ? ` at ${venue}` : ""} ${day}`;
    detail = `${verb} ${name} ${day}, also in ${selected.city}`;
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

  const reason = bothGoing && tab === "same" && mutual ? `Both going · ${mutual}` : [lead, likes || mutual || (sameArea && "same area as you")].filter(Boolean).join(" · ");

  const reasons = [detail];
  if (genres.length) reasons.push(`You both like ${genres.slice(0, 3).map(phrase).join(", ").replace(/, ([^,]*)$/, " and $1")}`);
  if (mutual) reasons.push(mutual);
  if (sameArea) reasons.push("You're in the same area");
  return { reason, reasons };
}

/**
 * viewer: { music, partyGenres, events: [{ eventId, status }] }
 * people: [{ id, name, music, partyGenres, events, mutualCount, distanceKm }]
 * Returns the three tabs in order. People with no real link are left out.
 * Same party and Interests never share a person; City can repeat people from
 * either, since it lists everyone in that city: going to an upcoming event
 * there first, then interested in one, then those with no plans yet.
 */
export function buildDeck({ viewer, people, selectedId, eventsById, today }) {
  const decks = { same: [], interests: [], city: [] };
  const selected = eventsById.get(selectedId);
  if (!selected) return decks;
  const mine = new Map(viewer.events.map((entry) => [entry.eventId, entry.status]));
  // City order: 2 going somewhere in the city, 1 interested, 0 no plans.
  const intent = new Map();

  for (const person of people) {
    const place = placeOf({ person, selected, mine, eventsById, today });
    if (!place) continue;
    const genres = sharedGenres(viewer, person);
    const mutualCount = person.mutualCount || 0;
    const card = {
      ...person,
      sharedMusic: genres,
      goingToo: place.status === "going" && mine.get(place.event?.id) === "going",
      status: place.status,
      noPlans: !place.event,
      matchEventId: place.event?.id ?? null,
      ...explain({ place, selected, mine, genres, mutualCount, today, sameArea: person.sameArea }),
    };
    decks[place.tab].push(card);
    // City is everyone in the selected party's city, so people from the other
    // tabs show there too.
    const [plan] = cityEvents({ person, selected, eventsById, today });
    intent.set(card, plan ? (plan.status === "going" ? 2 : 1) : 0);
    if (place.tab !== "city" && (plan || sameCity(person.city, selected.city))) decks.city.push(card);
  }

  for (const tab of TABS) {
    decks[tab].sort(
      (a, b) =>
        (tab === "city" ? intent.get(b) - intent.get(a) : 0) ||
        Number(b.goingToo) - Number(a.goingToo) ||
        b.sharedMusic.length - a.sharedMusic.length ||
        (b.mutualCount || 0) - (a.mutualCount || 0) ||
        (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity) ||
        String(a.name).localeCompare(String(b.name)),
    );
  }
  return decks;
}

// The short line under a name on the wall: only things two people really share.
export function caption({ genres, mutualCount, sameArea, area }) {
  const mutual = mutualCount ? `${mutualCount} mutual ${mutualCount === 1 ? "vibe" : "vibes"}` : "";
  if (mutualCount > 1) return mutual;
  if (genres.length) return `Both like ${phrase(genres[0])}`;
  return mutual || (sameArea ? "Same area as you" : area || "");
}

/**
 * Every party in the selected party's city on its date. Each lists who is going,
 * then who is interested, those sharing the most first. The viewer's own party
 * leads, then the busiest.
 */
export function buildLineup({ viewer, people, selected, eventsById, today }) {
  const mine = new Map(viewer.events.map((entry) => [entry.eventId, entry.status]));
  const shown = new Map();
  const out = new Set();

  const parties = [...eventsById.values()]
    .filter((event) => event.dateISO === selected.dateISO && sameCity(event.city, selected.city))
    .map((event) => {
      const attendees = people
        .flatMap((person) => {
          const status = person.events.find((entry) => entry.eventId === event.id)?.status;
          if (!status) return [];
          const genres = sharedGenres(viewer, person);
          const mutualCount = person.mutualCount || 0;
          const goingToo = status === "going" && mine.get(event.id) === "going";
          const tab = goingToo ? "same" : !mine.has(event.id) && status === "going" ? "city" : "interests";
          shown.set(person.id, person);
          if (status === "going") out.add(person.id);
          return [{
            id: person.id,
            status,
            goingToo,
            matchEventId: event.id,
            sharedMusic: genres,
            caption: caption({ genres, mutualCount, sameArea: person.sameArea, area: person.area }),
            ...explain({ place: { tab, event, status }, selected: event, mine, genres, mutualCount, today, sameArea: person.sameArea }),
            order: [genres.length, mutualCount, person.distanceKm ?? Infinity, String(person.name)],
          }];
        })
        .sort(
          (a, b) =>
            Number(b.status === "going") - Number(a.status === "going") ||
            b.order[0] - a.order[0] ||
            b.order[1] - a.order[1] ||
            a.order[2] - b.order[2] ||
            a.order[3].localeCompare(b.order[3]),
        )
        .map(({ order, ...attendee }) => attendee);
      const going = attendees.filter((item) => item.status === "going").length;
      return { ...event, myStatus: mine.get(event.id) || null, going, interested: attendees.length - going, attendees };
    })
    .sort(
      (a, b) =>
        Number(b.myStatus === "going") - Number(a.myStatus === "going") ||
        b.going - a.going ||
        b.interested - a.interested ||
        a.name.localeCompare(b.name),
    );

  return { parties, people: [...shown.values()], total: out.size };
}

// When a chat last moved: "21:14" today, "FRI" within the week, else "28 NOV".
export function chatTime(iso, now = new Date()) {
  const date = new Date(iso);
  if (!iso || Number.isNaN(date.getTime())) return "";
  const midnight = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const days = Math.round((midnight(now) - midnight(date)) / 86_400_000);
  const part = (options) => new Intl.DateTimeFormat("en-US", options).format(date);
  if (days <= 0) return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
  if (days < 7) return part({ weekday: "short" }).toUpperCase();
  return `${part({ day: "2-digit" })} ${part({ month: "short" })}`.toUpperCase();
}
