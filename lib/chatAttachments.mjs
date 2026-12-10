// What a chat message can carry besides text: a party, a meeting point or a
// sticker. Checked here, on the server, before anything is saved.
import { stickerById } from "./stickers.mjs";

export const KINDS = ["text", "party", "meet", "sticker"];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const clean = (value, max) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, max + 1) : "");

// The party as the card shows it, frozen when it is sent.
export const partySnapshot = (event) => ({
  eventId: event.id,
  name: event.name,
  dateISO: event.dateISO,
  dateLabel: event.dateLabel,
  time: event.time,
  venue: event.venueShort || event.venue || "",
  city: event.city || "",
});

/**
 * body: what the client sent. myNights: Map of event id → event, the parties
 * I have on my plans (only those can be shared or used for a meeting point).
 * → { kind, text, data } or { error }
 */
export function parseMessage(body, myNights) {
  const kind = KINDS.includes(body?.kind) ? body.kind : "text";

  if (kind === "text") {
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 1200) return { error: "Messages must be 1-1200 characters." };
    return { kind, text, data: null };
  }

  if (kind === "sticker") {
    const sticker = stickerById(body.sticker);
    if (!sticker) return { error: "Choose a sticker from the pack." };
    return { kind, text: `Sent a sticker: ${sticker.label}`, data: { sticker: sticker.id } };
  }

  if (kind === "party") {
    const event = myNights.get(Number(body.eventId));
    if (!event) return { error: "You can only share a party on your plans." };
    return { kind, text: `Shared a party: ${event.name}`, data: partySnapshot(event) };
  }

  // A meeting point: a place, maybe a time, maybe the night it is for.
  const place = clean(body.place, 80);
  if (place.length < 2 || place.length > 80) return { error: "Name the meeting point in 2-80 characters." };
  const time = clean(body.time, 5);
  if (time && !TIME.test(time)) return { error: "Use a time like 21:30." };
  let night = null;
  if (body.eventId != null && body.eventId !== "") {
    const event = myNights.get(Number(body.eventId));
    if (!event) return { error: "Pick one of your parties, or none." };
    night = partySnapshot(event);
  }
  return { kind, text: `Meeting point: ${place}${time ? ` at ${time}` : ""}`, data: { place, time: time || "", night } };
}

// A link that opens the place in a maps app. No key, no cost.
export function mapsLink({ place, night }) {
  const where = [place, night?.venue && !place.toLowerCase().includes(night.venue.toLowerCase()) ? night.venue : "", night?.city].filter(Boolean).join(", ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(where)}`;
}
