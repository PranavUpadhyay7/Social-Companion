import test from "node:test";
import assert from "node:assert/strict";
import { keepsTheirVibe } from "../lib/demoPeople.mjs";

test("a demo person keeps their vibe when demo data is on", () => {
  assert.equal(keepsTheirVibe("demo-ananya", true), true);
});

test("a real person's vibe goes when they are unvibed", () => {
  assert.equal(keepsTheirVibe("665f1c", true), false);
});

test("nothing is kept when demo data is off", () => {
  assert.equal(keepsTheirVibe("demo-ananya", false), false);
});
