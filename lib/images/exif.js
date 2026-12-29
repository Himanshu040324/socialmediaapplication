import { hasTextAt, viewOf } from "@/lib/images/bytes";

// Exif is the block in a photo with its hidden details: the place, the time and the
// camera. It also says how to turn the photo, which is the only part to keep.

const ORIENTATION_TAG = 0x0112;
const NOT_TURNED = 1;

// Not every program writes this before the block.
export const EXIF_PREFIX = "Exif\0\0";

// A number from 1 to 8.
export function readOrientation(exif) {
  const tiff = hasTextAt(exif, 0, EXIF_PREFIX) ? exif.subarray(EXIF_PREFIX.length) : exif;
  const view = viewOf(tiff);

  try {
    const isLittleEndian = hasTextAt(tiff, 0, "II");
    const directory = view.getUint32(4, isLittleEndian);
    const entryCount = view.getUint16(directory, isLittleEndian);

    for (let index = 0; index < entryCount; index += 1) {
      const entry = directory + 2 + index * 12;
      if (view.getUint16(entry, isLittleEndian) === ORIENTATION_TAG) {
        const orientation = view.getUint16(entry + 8, isLittleEndian);
        return orientation >= 1 && orientation <= 8 ? orientation : NOT_TURNED;
      }
    }
  } catch {
    // The block is damaged, so browsers don't turn the photo either.
  }
  return NOT_TURNED;
}

// A new block with only the orientation, or null when the photo isn't turned.
export function makeOrientationExif(orientation) {
  if (orientation === NOT_TURNED) return null;

  // The header, one entry (the tag, a 16-bit number, one of them, the value) and
  // where the next list of entries is: nowhere.
  // prettier-ignore
  return Uint8Array.of(
    0x4d, 0x4d, 0, 42, 0, 0, 0, 8,
    0, 1,
    0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0,
    0, 0, 0, 0,
  );
}
