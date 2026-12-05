import test from "node:test";
import assert from "node:assert/strict";
import { clientAddress, rateLimitKey, routeGroup } from "../lib/rateLimitKey.mjs";
import { applyChatUpdates, mergeMessages, sameConversations } from "../lib/chatMessages.mjs";

const key = (extra) => rateLimitKey({ address: "direct", method: "GET", pathname: "/api/chat/updates", ...extra });

test("signed-in people get separate rate limit buckets", () => {
  assert.notEqual(key({ userId: "a" }), key({ userId: "b" }));
  assert.equal(key({ userId: "a", address: "1.1.1.1" }), key({ userId: "a", address: "2.2.2.2" }));
});

test("changing an id does not create a new bucket", () => {
  assert.equal(routeGroup("/api/events/1/attendees"), routeGroup("/api/events/999/attendees"));
  assert.equal(routeGroup("/api/conversations/abc/messages/"), "/api/conversations/:id/messages");
  assert.equal(routeGroup("/api/events/counts"), "/api/events/counts");
  assert.equal(routeGroup("/api/events/activity"), "/api/events/activity");
});

test("forwarded addresses are read only behind a trusted proxy", () => {
  const headers = new Headers({ "x-forwarded-for": "9.9.9.9, 10.0.0.1" });
  assert.equal(clientAddress(headers, false), "direct");
  assert.equal(clientAddress(headers, true), "9.9.9.9");
});

const message = (id, second, conversationId = "one") => ({ id, conversationId, createdAt: `2026-12-05T10:00:0${second}.000Z` });

test("new chat messages are merged once and kept in order", () => {
  const existing = [message("a", 1)];
  assert.equal(mergeMessages(existing, [message("a", 1)]), existing);
  assert.deepEqual(mergeMessages(existing, [message("c", 3), message("b", 2), message("a", 1)]).map((item) => item.id), ["a", "b", "c"]);
});

test("updates move the conversation with the newest message to the top", () => {
  const chats = [{ id: "one", messages: [message("a", 2)], lastMessageAt: message("a", 2).createdAt }, { id: "two", messages: [], lastMessageAt: null }];
  assert.equal(applyChatUpdates(chats, []), chats);
  assert.equal(applyChatUpdates(chats, [message("z", 5, "two")])[0].id, "two");
  assert.equal(sameConversations(chats, ["two", "one"]), true);
  assert.equal(sameConversations(chats, ["one"]), false);
});
