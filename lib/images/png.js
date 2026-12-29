import { hasTextAt, toBytes, viewOf } from "@/lib/images/bytes";
import { makeOrientationExif, readOrientation } from "@/lib/images/exif";

const SIGNATURE = "\x89PNG\r\n\x1a\n";

// A PNG is a list of chunks. Each one is its length, its name, its content and a
// checksum. These are the ones for the pixels, the colors and the animation.
const NEEDED_CHUNKS = new Set([
  "IHDR", "PLTE", "IDAT", "IEND", "tRNS", "bKGD", "pHYs", "sBIT",
  "gAMA", "cHRM", "sRGB", "iCCP", "cICP", "mDCV", "cLLI",
  "acTL", "fcTL", "fdAT",
]);

function getChecksum(bytes) {
  let checksum = 0xffffffff;
  for (const byte of bytes) {
    checksum ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      checksum = (checksum >>> 1) ^ (checksum & 1 ? 0xedb88320 : 0);
    }
  }
  return ~checksum >>> 0;
}

function makeExifChunk(orientation) {
  const exif = makeOrientationExif(orientation);
  if (!exif) return [];

  const chunk = new Uint8Array(12 + exif.length);
  chunk.set(toBytes("eXIf"), 4);
  chunk.set(exif, 8);
  viewOf(chunk).setUint32(0, exif.length);
  viewOf(chunk).setUint32(8 + exif.length, getChecksum(chunk.subarray(4, 8 + exif.length)));
  return [chunk];
}

function removeDetails(bytes) {
  const view = viewOf(bytes);
  const kept = [];
  let orientation = 1;
  let position = SIGNATURE.length;
  let name;

  // Whatever comes after the last chunk isn't part of the picture.
  while (name !== "IEND") {
    const end = position + 12 + view.getUint32(position);
    if (end > bytes.length) throw new Error("A chunk is cut off.");
    name = String.fromCharCode(...bytes.subarray(position + 4, position + 8));

    if (NEEDED_CHUNKS.has(name)) {
      kept.push(bytes.subarray(position, end));
    } else if (name === "eXIf") {
      orientation = readOrientation(bytes.subarray(position + 8, end - 4));
    }
    position = end;
  }

  // The first chunk always has to be the header.
  const [header, ...others] = kept;
  return [toBytes(SIGNATURE), header, ...makeExifChunk(orientation), ...others];
}

export const png = {
  type: "image/png",
  extension: "png",
  matches: (start) => hasTextAt(start, 0, SIGNATURE),
  removeDetails,
};
