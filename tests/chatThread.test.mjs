import test from "node:test";
import assert from "node:assert/strict";
import { dayLabel, threadItems } from "../lib/chatThread.mjs";

const at = (day, hour, minute) => new Date(2026, 11, day, hour, minute).toISOString();
const msg = (id, from, when) => ({ id, from, createdAt: when });
const now = new Date(2026, 11, 9, 18, 0);

test("day labels: today, yesterday, then a date", () => {
  assert.equal(dayLabel(new Date(2026, 11, 9, 1, 0), now), "Today");
  assert.equal(dayLabel(new Date(2026, 11, 8, 23, 59), now), "Yesterday");
  assert.equal(dayLabel(new Date(2026, 11, 1, 12, 0), now), "1 Dec");
  assert.equal(dayLabel(new Date(2025, 11, 1, 12, 0), now), "1 Dec 2025");
});

test("thread: groups runs from one person, splits on sender, gap and day", () => {
  const items = threadItems(
    [
      msg("a", "them", at(8, 22, 0)),
      msg("b", "them", at(8, 22, 2)),
      msg("c", "me", at(8, 22, 3)),
      msg("d", "me", at(8, 22, 20)), // same sender but more than 5 minutes later
      msg("e", "me", at(9, 9, 0)), // next day
    ],
    now,
  );
  assert.deepEqual(
    items.map((item) => (item.type === "day" ? item.label : `${item.from}:${item.messages.map((m) => m.id).join("")}@${item.time}`)),
    ["Yesterday", "them:ab@22:02", "me:c@22:03", "me:d@22:20", "Today", "me:e@09:00"],
  );
  assert.deepEqual(threadItems([], now), []);
});

test("list times: clock today, then Yesterday, a weekday, a date", async () => {
  const { listTime } = await import("../lib/chatThread.mjs");
  assert.equal(listTime(new Date(2026, 11, 9, 15, 45), now), "15:45");
  assert.equal(listTime(new Date(2026, 11, 8, 9, 0), now), "Yesterday");
  assert.equal(listTime(new Date(2026, 11, 5, 9, 0), now), "Sat");
  assert.equal(listTime(new Date(2026, 10, 20, 9, 0), now), "20 Nov");
});
