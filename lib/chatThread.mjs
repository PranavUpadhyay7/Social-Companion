// Lays a conversation out for reading: a day label when the day changes, and
// runs of messages from the same person (within a few minutes) as one group.

export const GROUP_GAP_MS = 5 * 60 * 1000;

const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function dayLabel(date, now = new Date()) {
  if (sameDay(date, now)) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (sameDay(date, yesterday)) return "Yesterday";
  const options = { day: "numeric", month: "short" };
  if (date.getFullYear() !== now.getFullYear()) options.year = "numeric";
  return date.toLocaleDateString("en-GB", options);
}

export const clockTime = (date) => date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

// → [{ type: "day", key, label } | { type: "group", key, from, messages, time }]
// `time` is when the group's last message was sent.
export function threadItems(messages, now = new Date()) {
  const items = [];
  let group = null;
  let previous = null;
  for (const message of messages) {
    const at = new Date(message.createdAt);
    if (!previous || !sameDay(previous, at)) {
      items.push({ type: "day", key: `day-${message.id}`, label: dayLabel(at, now) });
      group = null;
    }
    if (group && group.from === message.from && at - previous < GROUP_GAP_MS) {
      group.messages.push(message);
      group.time = clockTime(at);
    } else {
      group = { type: "group", key: `group-${message.id}`, from: message.from, messages: [message], time: clockTime(at) };
      items.push(group);
    }
    previous = at;
  }
  return items;
}

// The time beside a chat in the list: "15:45" today, "Yesterday", a weekday
// within the week ("Mon"), then a date ("1 Dec").
export function listTime(date, now = new Date()) {
  if (sameDay(date, now)) return clockTime(date);
  const label = dayLabel(date, now);
  if (label === "Yesterday") return label;
  const start = (value) => new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const days = Math.round((start(now) - start(date)) / 86400000);
  if (days > 0 && days < 7) return date.toLocaleDateString("en-GB", { weekday: "short" });
  return label;
}
