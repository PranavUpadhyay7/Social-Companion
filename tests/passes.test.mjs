import test from "node:test";
import assert from "node:assert/strict";
import { COOLDOWN_DAYS, arrangeDecks, passEntry, standing } from "../lib/passes.mjs";

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 7, 12);
const daysAgo = (days) => new Date(now - days * DAY);
const tribe = { id: 10, name: "Saturday Tribe", city: "Dehradun" };
const other = { id: 11, name: "Sunset Sessions", city: "Dehradun" };
const pass = (event, tab, days) => passEntry({ event, tab, at: daysAgo(days) });

test("a pass counts only for its party, and City passes for every party in that city's City tab", () => {
  const record = { decision: "pass", passes: [pass(tribe, "same", 1)] };
  assert.equal(standing({ record, selected: tribe, tab: "same", now }), "hidden");
  assert.equal(standing({ record, selected: tribe, tab: "city", now }), "hidden");
  assert.equal(standing({ record, selected: other, tab: "same", now }), "seen");

  const city = { decision: "pass", passes: [pass(tribe, "city", 1)] };
  assert.equal(standing({ record: city, selected: other, tab: "city", now }), "hidden");
  assert.equal(standing({ record: city, selected: other, tab: "same", now }), "seen");
});

test("passed people come back after the cooldown, or sooner when their profile changed", () => {
  assert.equal(standing({ record: undefined, selected: tribe, tab: "same", now }), "new");
  assert.equal(standing({ record: { decision: "like", passes: [] }, selected: tribe, tab: "same", now }), "hidden");
  const old = { decision: "pass", passes: [pass(tribe, "same", COOLDOWN_DAYS)] };
  assert.equal(standing({ record: old, selected: tribe, tab: "same", now }), "again");
  const recent = { decision: "pass", passes: [pass(tribe, "same", 1)] };
  assert.equal(standing({ record: recent, change: { at: daysAgo(0.5), kind: "photo" }, selected: tribe, tab: "same", now }), "changed");
  assert.equal(standing({ record: recent, change: { at: daysAgo(2), kind: "photo" }, selected: tribe, tab: "same", now }), "hidden");
  // Older records with no party, and unvibes, count everywhere.
  assert.equal(standing({ record: { decision: "pass", updatedAt: daysAgo(1) }, selected: other, tab: "same", now }), "hidden");
  assert.equal(standing({ record: { decision: "pass", passes: [pass(null, "", 1)] }, selected: other, tab: "city", now }), "hidden");
});

test("decks put new people first, changed profiles next, second looks last, and cap new people across tabs", () => {
  const card = (id) => ({ id, name: id });
  const decks = { same: [card("again"), card("a"), card("changed"), card("b")], interests: [card("c")], city: [card("a"), card("d"), card("seen")] };
  const records = new Map([
    ["again", { decision: "pass", passes: [pass(tribe, "same", 5)] }],
    ["changed", { decision: "pass", passes: [pass(tribe, "same", 1)] }],
    ["seen", { decision: "pass", passes: [pass(other, "same", 1)] }],
  ]);
  const changes = new Map([["changed", { at: daysAgo(0.1), kind: "prompt" }]]);

  const open = arrangeDecks({ decks, records, changes, selected: tribe, now });
  assert.deepEqual(open.decks.same.map((item) => item.id), ["a", "b", "changed", "again"]);
  assert.equal(open.decks.same[2].seenLabel, "New prompt");
  assert.equal(open.decks.same[3].seenLabel, "You passed before");
  assert.deepEqual(open.decks.city.map((item) => item.id), ["a", "d", "seen"]);
  assert.equal(open.held, 0);

  // Two new people left today: a and b (Same party comes first); c and d wait.
  const capped = arrangeDecks({ decks, records, changes, selected: tribe, now, newLeft: 2 });
  assert.deepEqual(capped.decks.same.map((item) => item.id), ["a", "b", "changed", "again"]);
  assert.deepEqual(capped.decks.interests, []);
  assert.deepEqual(capped.decks.city.map((item) => item.id), ["a", "seen"]);
  assert.equal(capped.held, 2);
});
