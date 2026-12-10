import test from "node:test";
import assert from "node:assert/strict";
import { dateParts, planLine } from "../lib/chatNight.mjs";

test("plan line names who is going", () => {
  assert.equal(planLine({ mine: "going", theirs: "going", name: "Meher" }), "You're both going");
  assert.equal(planLine({ mine: "interested", theirs: "going", name: "Meher" }), "Meher is going, you're interested");
  assert.equal(planLine({ mine: "going", theirs: "interested", name: "Meher" }), "You're going, Meher is interested");
  assert.equal(planLine({ mine: null, theirs: "going", name: "Meher" }), "Meher is going");
  assert.equal(planLine({ mine: null, theirs: null, name: "Meher" }), null);
});

test("date parts from a night label", () => {
  assert.deepEqual(dateParts("WED 09 DEC"), { weekday: "Wed", day: "09", month: "Dec" });
});
