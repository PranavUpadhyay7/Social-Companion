import test from "node:test";
import assert from "node:assert/strict";
import { buildDeck, buildLineup, chatTime, clipLength, nightDate, pronounWords, sharedGenres, startTime, viewerNights } from "../lib/deck.mjs";
import { distanceBetween } from "../lib/areas.mjs";

const today = "2026-12-05";
const night = (id, name, dateISO = today, city = "Dehradun") => ({ id, name, dateISO, city, venue: `${name} House, Jakhan`, time: "22:00" });
const eventsById = new Map([
  night(1, "Saturday Tribe"),
  night(2, "Boiler Room"),
  night(3, "Deep Hours"),
  night(4, "Later Night", "2026-12-12"),
  night(5, "Mumbai Night", today, "Mumbai"),
  night(6, "Old Night", "2026-11-01"),
].map((event) => [event.id, event]));

const viewer = { music: ["Techno", "Afro house"], events: [{ eventId: 1, status: "going" }, { eventId: 2, status: "interested" }] };
const person = (id, events, extra = {}) => ({ id, name: id, music: [], events: events.map(([eventId, status]) => ({ eventId, status })), ...extra });
const deckFor = (people, who = viewer) => buildDeck({ viewer: who, people, selectedId: 1, eventsById, today });
const ids = (list) => list.map((item) => item.id);

test("same party and interests hold each person once; city holds everyone with an event in the city", () => {
  const decks = deckFor([
    person("city", [[3, "going"]]),
    person("interest", [[2, "interested"]]),
    person("same", [[1, "going"], [2, "interested"], [3, "going"]]),
    person("interestedInSelected", [[1, "interested"], [3, "going"]]),
  ]);
  assert.deepEqual(Object.keys(decks), ["same", "interests", "city"]);
  assert.deepEqual(ids(decks.same), ["same"]);
  assert.deepEqual(ids(decks.interests).sort(), ["interest", "interestedInSelected"]);
  assert.deepEqual(ids(decks.city).sort(), ["city", "interest", "interestedInSelected", "same"]);
});

test("people with no real link are left out", () => {
  const decks = deckFor([
    person("otherCity", [[5, "going"]]),
    person("past", [[6, "going"]]),
    person("nothing", []),
  ]);
  assert.deepEqual([...decks.same, ...decks.interests, ...decks.city], []);
});

test("city lists anyone going to or interested in an upcoming event in the city", () => {
  const decks = deckFor([
    person("otherDay", [[4, "going"]]),
    person("onlyInterestedElsewhere", [[3, "interested"]]),
  ]);
  assert.deepEqual(ids(decks.city).sort(), ["onlyInterestedElsewhere", "otherDay"]);
  assert.equal(decks.city.find((item) => item.id === "otherDay").reason, "Going to Later Night at Later Night House on SAT 12 DEC");
  assert.equal(decks.city.find((item) => item.id === "onlyInterestedElsewhere").reason, "Interested in Deep Hours at Deep Hours House tonight");
});

test("city also lists people who live there with no plans, after anyone with plans", () => {
  const decks = deckFor([
    person("idle", [], { city: " dehradun ", music: ["Techno"] }),
    person("idleElsewhere", [], { city: "Mumbai" }),
    person("interested", [[3, "interested"]], { music: ["Techno", "Afro house"] }),
    person("going", [[4, "going"]]),
    person("planElsewhere", [[5, "going"]], { city: "Dehradun" }),
  ]);
  assert.deepEqual(ids(decks.city), ["going", "interested", "idle", "planElsewhere"]);
  const idle = decks.city.find((item) => item.id === "idle");
  assert.equal(idle.reason, "No plans yet · both like techno");
  assert.deepEqual(idle.reasons, ["Lives in Dehradun, no plans yet", "You both like techno"]);
  assert.equal(idle.noPlans, true);
  assert.equal(idle.matchEventId, null);
  assert.equal(idle.goingToo, false);
  assert.deepEqual([...decks.same, ...decks.interests], []);
});

test("within a tab, shared music, then mutual vibes, then distance decide the order", () => {
  const going = [[1, "going"]];
  const decks = deckFor([
    person("far", going, { distanceKm: 9 }),
    person("near", going, { distanceKm: 1 }),
    person("mutual", going, { mutualCount: 2, distanceKm: 20 }),
    person("music", going, { music: ["techno"] }),
  ]);
  assert.deepEqual(ids(decks.same), ["music", "mutual", "near", "far"]);
});

test("reasons are built only from what two people really share", () => {
  const decks = deckFor([
    person("a", [[1, "going"]], { music: ["Techno", "Jazz"] }),
    person("b", [[1, "going"]], { mutualCount: 2 }),
    person("c", [[2, "interested"]]),
    person("d", [[3, "going"]]),
  ]);
  const [a, b] = decks.same;
  assert.equal(a.reason, "Both going to Saturday Tribe · both like techno");
  assert.deepEqual(a.reasons, ["You're both going to Saturday Tribe tonight", "You both like techno"]);
  assert.equal(a.goingToo, true);
  assert.equal(b.reason, "Both going · 2 mutual vibes");
  assert.equal(decks.interests[0].reason, "Both interested in Boiler Room");
  assert.equal(decks.interests[0].goingToo, false);
  assert.equal(decks.city.find((item) => item.id === "d").reason, "Going to Deep Hours at Deep Hours House tonight");
});

test("a viewer who is only interested is never told both are going", () => {
  const decks = deckFor([person("a", [[1, "going"]])], { music: [], events: [{ eventId: 1, status: "interested" }] });
  assert.equal(decks.same[0].reason, "Going to Saturday Tribe · you're interested");
  assert.equal(decks.same[0].goingToo, false);
});

test("my nights list upcoming Going first", () => {
  const nights = viewerNights([{ eventId: 2, status: "interested" }, { eventId: 4, status: "going" }, { eventId: 6, status: "going" }], eventsById, today);
  assert.deepEqual(ids(nights), [4, 2]);
});

test("genres, times, dates and distances read as the design writes them", () => {
  assert.deepEqual(sharedGenres({ partyGenres: "house, Disco" }, { music: ["House", "Pop"] }), ["House"]);
  assert.equal(startTime("10:00 PM - 4:00 AM"), "22:00");
  assert.equal(startTime("12:30 AM"), "00:30");
  assert.equal(startTime("Late"), "Late");
  assert.equal(nightDate(today), "SAT 05 DEC");
  assert.equal(distanceBetween("Jakhan", "Jakhan"), 0);
  assert.ok(distanceBetween("Rajpur Road", "Clement Town") > 8);
  assert.equal(distanceBetween("Rajpur Road", "Atlantis"), null);
});

test("profile wording follows pronouns, and clip lengths read as minutes", () => {
  assert.deepEqual(pronounWords("she/her"), { them: "her", their: "Her" });
  assert.deepEqual(pronounWords("He / Him"), { them: "him", their: "His" });
  assert.deepEqual(pronounWords("they/them"), { them: "them", their: "Their" });
  assert.deepEqual(pronounWords(""), { them: "them", their: "Their" });
  assert.equal(clipLength(8), "0:08");
  assert.equal(clipLength(75.4), "1:15");
  assert.equal(clipLength(null), "");
  assert.equal(clipLength(Infinity), "");
});

test("the lineup lists that city's parties that night: mine first, then the busiest", () => {
  const people = [
    person("a", [[1, "going"]], { music: ["Jazz"] }),
    person("b", [[1, "interested"], [3, "going"]], { music: ["Techno"] }),
    person("c", [[3, "going"], [2, "interested"]], { area: "Jakhan", sameArea: true }),
    person("d", [[5, "going"], [4, "going"]]),
  ];
  const lineup = buildLineup({ viewer, people, selected: eventsById.get(1), eventsById, today });
  assert.deepEqual(ids(lineup.parties), [1, 3, 2]);
  assert.deepEqual(lineup.parties.map((party) => [party.going, party.interested]), [[1, 1], [2, 0], [0, 1]]);
  assert.deepEqual(ids(lineup.parties[0].attendees), ["a", "b"]);
  assert.equal(lineup.total, 3);
  assert.deepEqual(ids(lineup.people).sort(), ["a", "b", "c"]);

  const [b, c] = lineup.parties[1].attendees;
  assert.equal(b.caption, "Both like techno");
  assert.equal(b.reason, "Going to Deep Hours at Deep Hours House tonight · both like techno");
  assert.equal(b.goingToo, false);
  assert.equal(c.caption, "Same area as you");
  assert.equal(c.reason, "Going to Deep Hours at Deep Hours House tonight · same area as you");
  assert.equal(lineup.parties[0].attendees[0].goingToo, true);
});

test("someone interested in a party that is not mine is described as only interested", () => {
  const lineup = buildLineup({ viewer, people: [person("a", [[3, "interested"]], { mutualCount: 3 })], selected: eventsById.get(1), eventsById, today });
  const [attendee] = lineup.parties.find((party) => party.id === 3).attendees;
  assert.equal(attendee.reason, "Interested in Deep Hours · 3 mutual vibes");
  assert.equal(attendee.caption, "3 mutual vibes");
});

test("chat times shorten as they age", () => {
  const now = new Date(2026, 11, 5, 23, 0);
  assert.equal(chatTime(new Date(2026, 11, 5, 21, 14).toISOString(), now), "21:14");
  assert.equal(chatTime(new Date(2026, 11, 4, 23, 30).toISOString(), now), "FRI");
  assert.equal(chatTime(new Date(2026, 10, 28, 9, 0).toISOString(), now), "28 NOV");
  assert.equal(chatTime(null, now), "");
});
