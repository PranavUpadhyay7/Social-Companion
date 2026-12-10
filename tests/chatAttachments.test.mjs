import test from "node:test";
import assert from "node:assert/strict";
import { mapsLink, parseMessage } from "../lib/chatAttachments.mjs";

const tribe = { id: 10, name: "Saturday Tribe", dateISO: "2026-12-12", dateLabel: "SAT 12 DEC", time: "22:00", venueShort: "The Vault", city: "Dehradun" };
const mine = new Map([[10, tribe]]);

test("plain text still works", () => {
  assert.deepEqual(parseMessage({ text: " hey " }, mine), { kind: "text", text: "hey", data: null });
  assert.ok(parseMessage({ text: "  " }, mine).error);
});

test("a sticker must be from the pack", () => {
  assert.equal(parseMessage({ kind: "sticker", sticker: "going" }, mine).data.sticker, "going");
  assert.ok(parseMessage({ kind: "sticker", sticker: "../../etc" }, mine).error);
});

test("only a party on my plans can be shared", () => {
  const sent = parseMessage({ kind: "party", eventId: 10 }, mine);
  assert.equal(sent.text, "Shared a party: Saturday Tribe");
  assert.equal(sent.data.venue, "The Vault");
  assert.ok(parseMessage({ kind: "party", eventId: 99 }, mine).error);
});

test("a meeting point needs a place and a real time", () => {
  const sent = parseMessage({ kind: "meet", place: "  Main   entrance ", time: "21:30", eventId: 10 }, mine);
  assert.equal(sent.text, "Meeting point: Main entrance at 21:30");
  assert.equal(sent.data.night.name, "Saturday Tribe");
  assert.ok(parseMessage({ kind: "meet", place: "x" }, mine).error);
  assert.ok(parseMessage({ kind: "meet", place: "Bar", time: "25:00" }, mine).error);
  assert.ok(parseMessage({ kind: "meet", place: "Bar", eventId: 99 }, mine).error);
  assert.equal(parseMessage({ kind: "meet", place: "Bar" }, mine).data.night, null);
});

test("maps link searches the place in the party's city", () => {
  const link = mapsLink({ place: "Main entrance", night: { venue: "The Vault", city: "Dehradun" } });
  assert.ok(link.endsWith(encodeURIComponent("Main entrance, The Vault, Dehradun")));
});
