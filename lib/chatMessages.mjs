// Merging helpers for chats that fetch only new messages.

// Returns the same array when nothing is new, so React can skip re-rendering.
export function mergeMessages(existing, incoming) {
  const known = new Set(existing.map((message) => message.id));
  const fresh = incoming.filter((message) => !known.has(message.id));
  if (!fresh.length) return existing;
  return [...existing, ...fresh].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function applyChatUpdates(chats, incoming) {
  let changed = false;
  const next = chats.map((chat) => {
    const messages = mergeMessages(chat.messages, incoming.filter((message) => message.conversationId === chat.id));
    if (messages === chat.messages) return chat;
    changed = true;
    return { ...chat, messages, lastMessageAt: messages.at(-1).createdAt };
  });
  if (!changed) return chats;
  return next.sort((a, b) => (b.lastMessageAt || "").localeCompare(a.lastMessageAt || ""));
}

export function sameConversations(chats, ids) {
  const known = new Set(chats.map((chat) => chat.id));
  return known.size === ids.length && ids.every((id) => known.has(id));
}
