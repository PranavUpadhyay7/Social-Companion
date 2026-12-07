import test from "node:test";
import assert from "node:assert/strict";
import { ANSWER_LIMIT, PROMPTS, cleanExtras, cleanPrompts, extrasOf } from "../lib/profileFields.mjs";

test("prompts keep only listed questions with answers, each once, at most three", () => {
  const long = "x".repeat(ANSWER_LIMIT + 20);
  const prompts = cleanPrompts([
    { question: PROMPTS[0], answer: "  Terrace, warm-up set  " },
    { question: "Made-up question", answer: "dropped" },
    { question: PROMPTS[1], answer: "   " },
    { question: PROMPTS[0], answer: "duplicate" },
    { question: PROMPTS[2], answer: long },
    { question: PROMPTS[3], answer: "third" },
    { question: PROMPTS[4], answer: "fourth, over the limit" },
  ]);
  assert.deepEqual(prompts.map((item) => item.question), [PROMPTS[0], PROMPTS[2], PROMPTS[3]]);
  assert.equal(prompts[0].answer, "Terrace, warm-up set");
  assert.equal(prompts[1].answer.length, ANSWER_LIMIT);
  assert.deepEqual(cleanPrompts("not a list"), []);
});

test("only the fields that are sent change, and habits must be from the list", () => {
  assert.deepEqual(cleanExtras({ work: "  Chef  ", drinks: "No" }).extras, { work: "Chef", drinks: "No" });
  assert.deepEqual(cleanExtras({}).extras, {});
  assert.deepEqual(cleanExtras({ smokes: "" }).extras, { smokes: "" });
  assert.ok(cleanExtras({ drinks: "Always" }).error);
});

test("profiles without the new fields read as empty", () => {
  assert.deepEqual(extrasOf({}), { work: "", hometown: "", languages: "", drinks: "", smokes: "", prompts: [] });
});
