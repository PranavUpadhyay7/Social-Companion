import sharp from "sharp";

// Re-encodes an uploaded photo on the server before it is stored. The browser
// shrinks large photos, but small ones are sent as they are and any client can
// skip that step, so this is where camera metadata (GPS location, device,
// time) is reliably removed: sharp keeps none unless asked to. Rotating first
// bakes in the EXIF orientation, which would otherwise be lost with the rest.
// Re-encoding also means only real pixels are stored, never a disguised file.
const MAX_PIXELS = 60_000_000;

export async function cleanImage(buffer, mime) {
  const image = sharp(buffer, { failOn: "error", limitInputPixels: MAX_PIXELS }).rotate();
  if (mime === "image/png") return image.png({ compressionLevel: 9 }).toBuffer();
  if (mime === "image/webp") return image.webp({ quality: 88 }).toBuffer();
  return image.jpeg({ quality: 88, mozjpeg: true }).toBuffer();
}

// The small copy used for avatars, lists and thumbnails: at most 600 px on
// the long side (sharp at twice the size of the largest small spot), WebP.
export const THUMB_EDGE = 600;

export async function thumbnail(buffer) {
  return sharp(buffer, { failOn: "error", limitInputPixels: MAX_PIXELS })
    .rotate()
    .resize(THUMB_EDGE, THUMB_EDGE, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer();
}
