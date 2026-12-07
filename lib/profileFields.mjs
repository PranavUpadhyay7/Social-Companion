// The optional, hand-written parts of a profile that the Discover card shows:
// a few basics and up to three prompts. Shared by the editors, the API and
// the card so the rules stay in one place.

export const PROMPTS = [
  "My ideal night out",
  "The song that gets me on the floor",
  "Find me at the party",
  "After the party, we're getting",
  "A green flag in a party buddy",
  "The best set I've ever heard",
  "We'll get along if",
  "My go-to dance move",
];

export const MAX_PROMPTS = 3;
export const ANSWER_LIMIT = 160;
export const HABITS = ["Yes", "Sometimes", "No"];

// Text basics: field, label in the editor, longest value.
export const BASICS = [
  { key: "work", label: "Work", limit: 80, placeholder: "Architect at a small studio" },
  { key: "hometown", label: "Hometown", limit: 60, placeholder: "Shimla" },
  { key: "languages", label: "Languages", limit: 120, placeholder: "Hindi, English" },
];

// How a habit reads on the card.
export const habitText = {
  drinks: { Yes: "Drinks", Sometimes: "Drinks sometimes", No: "Doesn't drink" },
  smokes: { Yes: "Smokes", Sometimes: "Smokes sometimes", No: "Doesn't smoke" },
};

const clean = (value, limit) => (typeof value === "string" ? value.trim().slice(0, limit) : "");

// Only prompts from the list, each once, with an answer; at most three.
export function cleanPrompts(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const question = clean(item?.question, 80);
    const answer = clean(item?.answer, ANSWER_LIMIT);
    if (!PROMPTS.includes(question) || !answer || seen.has(question)) continue;
    seen.add(question);
    out.push({ question, answer });
    if (out.length === MAX_PROMPTS) break;
  }
  return out;
}

// The parts of an update body that are present, cleaned. Missing keys are
// left out, so editors that do not show a field leave it untouched.
export function cleanExtras(body) {
  const extras = {};
  for (const { key, limit } of BASICS) {
    if (body[key] !== undefined) extras[key] = clean(body[key], limit);
  }
  for (const key of ["drinks", "smokes"]) {
    if (body[key] !== undefined) {
      const value = clean(body[key], 20);
      if (value && !HABITS.includes(value)) return { error: "Choose Yes, Sometimes or No." };
      extras[key] = value;
    }
  }
  if (body.prompts !== undefined) extras.prompts = cleanPrompts(body.prompts);
  return { extras };
}

// The same fields as a profile has them, with empty defaults.
export function extrasOf(profile) {
  return {
    work: profile.work || "",
    hometown: profile.hometown || "",
    languages: profile.languages || "",
    drinks: profile.drinks || "",
    smokes: profile.smokes || "",
    prompts: cleanPrompts(profile.prompts),
  };
}
