import { gif } from "@/lib/images/gif";
import { jpeg } from "@/lib/images/jpeg";
import { png } from "@/lib/images/png";
import { getSizeError, TYPE_ERROR } from "@/lib/images/rules";
import { webp } from "@/lib/images/webp";

const FORMATS = [jpeg, png, webp, gif];
const START_LENGTH = 12;

const OPEN_ERROR = "This file can't be opened. Choose it again.";
const DAMAGED_ERROR =
  "This picture can't be read. Save it again as a JPG or PNG, then choose the new file.";

async function readBytes(blob) {
  return new Uint8Array(await blob.arrayBuffer());
}

// Checks a file that someone chose and removes the hidden details of a photo, such as
// the place where it was taken. The pixels stay exactly the same, and so does an
// animation. Returns the picture to upload, or the message to show.
export async function prepareImage(file, place) {
  let format;
  let bytes;

  try {
    // The name and the type of a file can be wrong, so this looks inside.
    const start = await readBytes(file.slice(0, START_LENGTH));
    format = FORMATS.find(({ matches }) => matches(start));
    const error = format ? getSizeError(file.size, place) : TYPE_ERROR;
    if (error) return { error };

    bytes = await readBytes(file);
  } catch (error) {
    console.error("Could not open the file:", error.message);
    return { error: OPEN_ERROR };
  }

  try {
    const { type, extension, removeDetails } = format;
    return { image: { blob: new Blob(removeDetails(bytes), { type }), extension } };
  } catch (error) {
    console.error("Could not read the picture:", error.message);
    return { error: DAMAGED_ERROR };
  }
}
