import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { cleanImage } from "../lib/cleanImage.mjs";

const photo = (format) =>
  sharp({ create: { width: 40, height: 20, channels: 3, background: "#804060" } })
    // A phone photo: location in the EXIF, and turned sideways by orientation 6.
    .withExif({ IFD0: { Make: "PhoneCo" }, IFD3: { GPSLatitudeRef: "N", GPSLatitude: "30/1 19/1 0/1" } })
    .withMetadata({ orientation: 6 })
    .toFormat(format)
    .toBuffer();

for (const [format, mime] of [["jpeg", "image/jpeg"], ["png", "image/png"], ["webp", "image/webp"]]) {
  test(`${format} uploads lose their camera data and keep their orientation`, async () => {
    const before = await sharp(await photo(format)).metadata();
    assert.ok(before.exif, "the test photo should start with EXIF");

    const after = await sharp(await cleanImage(await photo(format), mime)).metadata();
    assert.equal(after.exif, undefined);
    assert.equal(after.format, format);
    // Orientation 6 is applied to the pixels, so the photo stays upright.
    assert.deepEqual([after.width, after.height, after.orientation], [20, 40, undefined]);
  });
}

test("files that are not really images are refused", async () => {
  await assert.rejects(cleanImage(Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01, 0x02]), "image/jpeg"));
});
