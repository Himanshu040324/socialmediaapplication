const MB = 1024 * 1024;

// Where pictures go. `bucket` is the folder in the storage and `name` is what the
// messages call the picture. The storage has the same limits and types, set in
// supabase/migrations/20261230040100_image_upload_limits.sql.
export const POST_IMAGES = { bucket: "post-images", name: "image", maxSize: 10 * MB };
export const AVATARS = { bucket: "avatars", name: "avatar", maxSize: 5 * MB };
export const BANNERS = { bucket: "banners", name: "banner", maxSize: 5 * MB };

// For the `accept` of a file input. The person can still choose something else.
export const ACCEPTED_TYPES = "image/jpeg,image/png,image/gif,image/webp";

export const TYPE_ERROR = "This file can't be used. Choose a JPG, PNG, GIF or WebP picture.";

export function getLimitText({ maxSize }) {
  return `JPG, PNG, GIF or WebP, up to ${maxSize / MB} MB`;
}

// Rounded up, so that a file just over the limit doesn't seem to be exactly at it.
export function getSizeError(size, { maxSize }) {
  if (size <= maxSize) return null;
  const sizeInMb = Math.ceil((size / MB) * 10) / 10;
  return `This picture is ${sizeInMb} MB. The limit is ${maxSize / MB} MB.`;
}
