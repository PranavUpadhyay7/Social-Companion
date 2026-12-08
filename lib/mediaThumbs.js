import { thumbnail } from "@/lib/cleanImage.mjs";

// Each stored photo gets a small copy in the same GridFS bucket, marked with
// metadata.thumbOf = the photo's id. Avatars and lists ask for it with
// ?size=thumb instead of downloading the full photo. Photos stored before
// thumbnails existed get theirs the first time one is asked for.
//
// A store is { bucket, db, name }: the GridFS bucket, its database and its name.

const indexed = new Set();
const making = new Map();

async function ensureIndex({ db, name }) {
  if (indexed.has(name)) return;
  indexed.add(name);
  await db.collection(`${name}.files`).createIndex({ "metadata.thumbOf": 1 }, { sparse: true }).catch(() => indexed.delete(name));
}

function writeThumb({ bucket }, buffer, metadata) {
  const upload = bucket.openUploadStream("thumbnail", { contentType: "image/webp", metadata: { ...metadata, kind: "thumb" } });
  upload.end(buffer);
  return new Promise((resolve, reject) => {
    upload.once("finish", resolve);
    upload.once("error", reject);
  });
}

async function readFile({ bucket }, id) {
  const chunks = [];
  for await (const chunk of bucket.openDownloadStream(id)) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const findThumb = async ({ bucket }, photoId) =>
  (await bucket.find({ "metadata.thumbOf": String(photoId) }).limit(1).toArray())[0] || null;

// Stores the small copy of a photo that has just been stored. A failure is
// not fatal: the copy is made later, when it is first asked for.
export async function saveThumb(store, photoId, photoBuffer, ownerProfileId) {
  try {
    await ensureIndex(store);
    await writeThumb(store, await thumbnail(photoBuffer), { ownerProfileId, thumbOf: String(photoId) });
  } catch {
    // Made on first request instead.
  }
}

// The small copy's file for a stored photo, made now if it is missing.
// Returns null when no copy can be made, so the caller sends the full photo.
export async function thumbFile(store, photo) {
  await ensureIndex(store);
  const existing = await findThumb(store, photo._id);
  if (existing) return existing;

  // Several requests for the same new thumbnail make it once.
  const key = `${store.name}:${photo._id}`;
  if (!making.has(key)) {
    const work = readFile(store, photo._id)
      .then(thumbnail)
      .then((buffer) => writeThumb(store, buffer, { ownerProfileId: photo.metadata?.ownerProfileId, thumbOf: String(photo._id) }))
      .finally(() => making.delete(key));
    making.set(key, work);
  }
  try {
    await making.get(key);
    return await findThumb(store, photo._id);
  } catch {
    return null;
  }
}

// Removes the small copies of a photo that is being deleted.
export async function deleteThumbs({ bucket }, photoId) {
  const thumbs = await bucket.find({ "metadata.thumbOf": String(photoId) }).toArray();
  await Promise.all(thumbs.map((file) => bucket.delete(file._id).catch(() => null)));
}
