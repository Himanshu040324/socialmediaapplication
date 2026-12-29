import { hasTextAt } from "@/lib/images/bytes";

export const gif = {
  type: "image/gif",
  extension: "gif",
  matches: (start) => hasTextAt(start, 0, "GIF87a") || hasTextAt(start, 0, "GIF89a"),
  // Cameras and phones don't save photos as GIF, so there is no place to remove.
  removeDetails: (bytes) => [bytes],
};
