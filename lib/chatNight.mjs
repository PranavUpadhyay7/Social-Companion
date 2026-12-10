// The party a chat is about, as the card under the chat header shows it.

// Who is going, in plain words. Null when neither of you has it on your plans.
export function planLine({ mine, theirs, name }) {
  if (mine === "going" && theirs === "going") return "You're both going";
  if (mine === "interested" && theirs === "interested") return "You're both interested";
  if (theirs === "going") return mine === "interested" ? `${name} is going, you're interested` : `${name} is going`;
  if (mine === "going") return theirs === "interested" ? `You're going, ${name} is interested` : "You're going";
  if (theirs === "interested") return `${name} is interested`;
  if (mine === "interested") return "You're interested";
  return null;
}

// "WED 09 DEC" → { weekday: "Wed", day: "09", month: "Dec" }
export function dateParts(label) {
  const [weekday = "", day = "", month = ""] = String(label || "").split(" ");
  const title = (word) => word.charAt(0) + word.slice(1).toLowerCase();
  return { weekday: title(weekday), day, month: title(month) };
}
