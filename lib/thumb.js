// The address of the small copy of a stored photo (lib/mediaThumbs.js), for
// avatars, lists and thumbnails. Anything else (sample images, Google photos,
// previews of a file not yet uploaded) is returned as it is.
const STORED = /^\/api\/(profile|events)\/media\/[a-f0-9]{24}$/i;

export const thumbOf = (src) => (typeof src === "string" && STORED.test(src) ? `${src}?size=thumb` : src);
