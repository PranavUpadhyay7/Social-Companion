// Real photos for a demo person: put them in public/images/people/<name>/
// (for example public/images/people/ananya/1.jpg). Up to five are used, in
// file-name order, and the first is the main one. Without any, the drawn
// stand-ins from data/clubbers.js are used.
import { readdirSync } from "node:fs";
import path from "node:path";

const IMAGE = /\.(jpe?g|png|webp)$/i;

function filesFor(key) {
  try {
    return readdirSync(path.join(process.cwd(), "public", "images", "people", key))
      .filter((name) => IMAGE.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function withPhotos(clubber) {
  const key = clubber.id.replace(/^demo-/, "");
  const files = filesFor(key);
  if (!files.length) return clubber;
  const media = files.map((name, index) => ({
    id: `demo-${key}-photo-${index + 1}`,
    type: "image",
    src: `/images/people/${key}/${encodeURIComponent(name)}`,
    alt: `Photo of ${clubber.name}, ${index + 1}`,
  }));
  return { ...clubber, image: media[0].src, media };
}
