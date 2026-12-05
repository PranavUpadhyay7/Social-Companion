// Shrinks a photo in the browser before upload: smaller requests (some hosts
// refuse bodies over about 4.5 MB) and less storage. Re-encoding also drops
// camera metadata such as location.
const TARGET_BYTES = 1_000_000;
const STEPS = [
  [2000, 0.85],
  [2000, 0.72],
  [1600, 0.72],
  [1200, 0.65],
];

export const MAX_SOURCE_IMAGE_BYTES = 25 * 1024 * 1024;

function encode(bitmap, maxEdge, type, quality) {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (type === "image/jpeg") {
    // JPEG has no transparency; without this, clear areas turn black.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

// Returns the original file when it is already small or cannot be processed.
export async function shrinkImage(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size <= TARGET_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    let type = "image/webp";
    let best = null;
    for (const [maxEdge, quality] of STEPS) {
      let blob = await encode(bitmap, maxEdge, type, quality);
      if (blob && blob.type !== type) {
        // This browser cannot write WebP.
        type = "image/jpeg";
        blob = await encode(bitmap, maxEdge, type, quality);
      }
      if (blob) best = blob;
      if (best && best.size <= TARGET_BYTES) break;
    }
    bitmap.close();
    if (!best || best.size >= file.size) return file;
    const extension = best.type === "image/webp" ? "webp" : "jpg";
    return new File([best], `${file.name.replace(/\.[^.]+$/, "")}.${extension}`, { type: best.type });
  } catch {
    return file;
  }
}
