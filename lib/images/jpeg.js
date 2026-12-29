import { hasTextAt, toBytes, viewOf } from "@/lib/images/bytes";
import { EXIF_PREFIX, makeOrientationExif, readOrientation } from "@/lib/images/exif";

// A JPEG is a list of segments. Each one starts with 0xff, its kind and its length.
const START_OF_SCAN = 0xda;
const END_OF_IMAGE = 0xd9;
const APP0 = 0xe0;
const APP1 = 0xe1;
const APP2 = 0xe2;
const APP14 = 0xee;
const APP15 = 0xef;
const COMMENT = 0xfe;

function holdsDetails(kind) {
  return (kind >= APP0 && kind <= APP15) || kind === COMMENT;
}

// The only ones of that kind that change how the picture looks: its colors.
function isNeeded(kind, content) {
  return (
    (kind === APP0 && hasTextAt(content, 0, "JFIF\0")) ||
    (kind === APP2 && hasTextAt(content, 0, "ICC_PROFILE\0")) ||
    (kind === APP14 && hasTextAt(content, 0, "Adobe"))
  );
}

// The pixels come after a scan segment, without a length. In them, 0xff is followed
// by 0 or by a restart marker (0xd0 to 0xd7). Anything else is the next segment.
function findNextSegment(bytes, start) {
  let position = bytes.indexOf(0xff, start);
  while (position !== -1 && position + 1 < bytes.length) {
    const next = bytes[position + 1];
    const isPixels = next === 0 || next === 0xff || (next >= 0xd0 && next <= 0xd7);
    if (!isPixels) return position;
    position = bytes.indexOf(0xff, position + 1);
  }
  return bytes.length;
}

function makeExifSegment(orientation) {
  const exif = makeOrientationExif(orientation);
  if (!exif) return [];

  const length = 2 + EXIF_PREFIX.length + exif.length;
  return [Uint8Array.of(0xff, APP1, 0, length), toBytes(EXIF_PREFIX), exif];
}

function removeDetails(bytes) {
  const view = viewOf(bytes);
  const kept = [];
  let orientation = 1;
  let position = 2;

  // Phones can put a second picture or a video after the end, with its own details.
  // Some files just stop, without an end.
  while (position < bytes.length) {
    if (view.getUint8(position) !== 0xff) throw new Error("There is no segment here.");
    const kind = view.getUint8(position + 1);

    if (kind === 0xff) {
      position += 1;
      continue;
    }
    if (kind === END_OF_IMAGE) {
      kept.push(bytes.subarray(position, position + 2));
      break;
    }

    let end = position + 2 + view.getUint16(position + 2);
    if (end > bytes.length) throw new Error("A segment is cut off.");
    const content = bytes.subarray(position + 4, end);

    if (kind === START_OF_SCAN) end = findNextSegment(bytes, end);
    if (!holdsDetails(kind) || isNeeded(kind, content)) {
      kept.push(bytes.subarray(position, end));
    } else if (kind === APP1 && hasTextAt(content, 0, EXIF_PREFIX)) {
      orientation = readOrientation(content);
    }
    position = end;
  }

  return [bytes.subarray(0, 2), ...makeExifSegment(orientation), ...kept];
}

export const jpeg = {
  type: "image/jpeg",
  extension: "jpg",
  matches: (start) => start[0] === 0xff && start[1] === 0xd8 && start[2] === 0xff,
  removeDetails,
};
