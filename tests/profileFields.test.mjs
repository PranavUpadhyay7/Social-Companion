import test from "node:test";
import assert from "node:assert/strict";
import { ANSWER_LIMIT, QUESTION_LIMIT, cleanExtras, cleanPrompts, extrasOf } from "../lib/profileFields.mjs";

test("members write their own prompts: each needs a question and an answer, at most three", () => {
  const long = "x".repeat(ANSWER_LIMIT + 20);
  const prompts = cleanPrompts([
    { question: "  My ideal night out ", answer: "  Terrace, warm-up set  " },
    { question: "", answer: "an answer with no question" },
    { question: "Song that gets me dancing", answer: "   " },
    { question: "My ideal night out", answer: "the same question again is fine" },
    { question: "q".repeat(QUESTION_LIMIT + 20), answer: long },
    { question: "A fourth one", answer: "over the limit" },
  ]);
  assert.deepEqual(prompts.map((item) => item.question), ["My ideal night out", "My ideal night out", "q".repeat(QUESTION_LIMIT)]);
  assert.equal(prompts[0].answer, "Terrace, warm-up set");
  assert.equal(prompts[2].answer.length, ANSWER_LIMIT);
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
