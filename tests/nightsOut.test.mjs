import test from "node:test";
import assert from "node:assert/strict";
import { nightsOutBand } from "../lib/nightsOut.mjs";
import { relativeNight, visibleNights } from "../lib/deck.mjs";

test("nights out: nothing below 3 check-ins, then bands by the last 90 days", () => {
  assert.equal(nightsOutBand(undefined), null);
  assert.equal(nightsOutBand({ total: 2, recent: 2 }), null);
  assert.deepEqual(nightsOutBand({ total: 3, recent: 0 }), { level: "verified", label: "" });
  assert.deepEqual(nightsOutBand({ total: 20, recent: 2 }), { level: "verified", label: "" });
  assert.deepEqual(nightsOutBand({ total: 3, recent: 3 }), { level: "few", label: "Out every few weeks" });
  assert.deepEqual(nightsOutBand({ total: 9, recent: 7 }), { level: "few", label: "Out every few weeks" });
  assert.deepEqual(nightsOutBand({ total: 8, recent: 8 }), { level: "weekends", label: "Out most weekends" });
});

test("relative night: tonight, tomorrow, weekday within the week, then a date", () => {
  const today = "2026-12-08"; // a Tuesday
  assert.equal(relativeNight("2026-12-08", today), "Tonight");
  assert.equal(relativeNight("2026-12-09", today), "Tomorrow");
  assert.equal(relativeNight("2026-12-12", today), "Sat");
  assert.equal(relativeNight("2026-12-14", today), "Mon");
  assert.equal(relativeNight("2026-12-15", today), "15 Dec");
  assert.equal(relativeNight("2027-01-02", today), "2 Jan");
});

test("visible nights: only shared parties and the ones kept, never the rest", () => {
  const today = "2026-12-08";
  const eventsById = new Map([
    [1, { id: 1, name: "Shared", dateISO: "2026-12-08" }],
    [2, { id: 2, name: "Kept", dateISO: "2026-12-09" }],
    [3, { id: 3, name: "Private", dateISO: "2026-12-10" }],
    [4, { id: 4, name: "Past", dateISO: "2026-12-01" }],
  ]);
  const theirs = [
    { eventId: 1, status: "going" },
    { eventId: 2, status: "interested" },
    { eventId: 3, status: "going" },
    { eventId: 4, status: "going" },
  ];
  const mine = new Map([[1, "interested"], [4, "going"]]);
  const shown = visibleNights(theirs, { eventsById, today, mine, keep: [2] });
  assert.deepEqual(shown.map((night) => [night.name, night.status, night.myStatus, night.when]), [
    ["Shared", "going", "interested", "Tonight"],
    ["Kept", "interested", null, "Tomorrow"],
  ]);
  assert.deepEqual(visibleNights(theirs, { eventsById, today, mine: new Map() }), []);
});
