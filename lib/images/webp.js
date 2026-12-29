import { hasTextAt, toBytes, viewOf } from "@/lib/images/bytes";
import { makeOrientationExif, readOrientation } from "@/lib/images/exif";

// A WebP starts with "RIFF", its size and "WEBP". Then comes a list of chunks: a name,
// the length and the content, which is filled up to an even length.
const HEADER_LENGTH = 12;

// These are the ones for the pixels, the colors and the animation.
const NEEDED_CHUNKS = new Set(["VP8 ", "VP8L", "VP8X", "ALPH", "ANIM", "ANMF", "ICCP"]);

// The first byte of a VP8X chunk says which other chunks there are.
const HAS_EXIF = 0x08;
const HAS_XMP = 0x04;

function makeChunk(name, content) {
  const chunk = new Uint8Array(8 + content.length + (content.length % 2));
  chunk.set(toBytes(name));
  viewOf(chunk).setUint32(4, content.length, true);
  chunk.set(content, 8);
  return chunk;
}

function makeHeader(chunks) {
  const size = chunks.reduce((total, chunk) => total + chunk.length, "WEBP".length);
  const header = new Uint8Array(HEADER_LENGTH);
  header.set(toBytes("RIFF"));
  viewOf(header).setUint32(4, size, true);
  header.set(toBytes("WEBP"), 8);
  return header;
}

function removeDetails(bytes) {
  const view = viewOf(bytes);
  // Whatever comes after this size isn't part of the picture.
  const fileEnd = 8 + view.getUint32(4, true);
  if (fileEnd > bytes.length) throw new Error("The file is cut off.");

  const kept = [];
  let features = null;
  let orientation = 1;
  let position = HEADER_LENGTH;

  while (position + 8 <= fileEnd) {
    const name = String.fromCharCode(...bytes.subarray(position, position + 4));
    const contentEnd = position + 8 + view.getUint32(position + 4, true);
    if (contentEnd > fileEnd) throw new Error("A chunk is cut off.");
    const content = bytes.subarray(position + 8, contentEnd);

    if (NEEDED_CHUNKS.has(name)) {
      const chunk = makeChunk(name, content);
      if (name === "VP8X") features = chunk;
      kept.push(chunk);
    } else if (name === "EXIF") {
      orientation = readOrientation(content);
    }
    position = contentEnd + (content.length % 2);
  }
  if (kept.length === 0) throw new Error("There is no picture in the file.");

  // Without a VP8X chunk, a file can't have details.
  if (features) {
    const exif = makeOrientationExif(orientation);
    features[8] &= ~(HAS_EXIF | HAS_XMP);
    if (exif) {
      features[8] |= HAS_EXIF;
      kept.push(makeChunk("EXIF", exif));
    }
  }
  return [makeHeader(kept), ...kept];
}

export const webp = {
  type: "image/webp",
  extension: "webp",
  matches: (start) => hasTextAt(start, 0, "RIFF") && hasTextAt(start, 8, "WEBP"),
  removeDetails,
};
