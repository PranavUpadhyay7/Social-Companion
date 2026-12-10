// The SceneMates sticker pack. The pictures live in public/stickers/<id>.svg.
export const STICKERS = [
  { id: "going", label: "Going" },
  { id: "see-you-inside", label: "See you inside" },
  { id: "doors-open", label: "Doors open" },
  { id: "on-my-way", label: "On my way" },
  { id: "where-are-you", label: "Where are you?" },
  { id: "dance-floor", label: "Dance floor" },
  { id: "last-call", label: "Last call" },
  { id: "great-night", label: "Great night" },
];

export const stickerById = (id) => STICKERS.find((sticker) => sticker.id === id) || null;
export const stickerSrc = (id) => `/stickers/${id}.svg`;
