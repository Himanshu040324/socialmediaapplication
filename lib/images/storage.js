import { getSizeError, TYPE_ERROR } from "@/lib/images/rules";

function getUploadError(error, image, place) {
  if (error.statusCode === "413") {
    return getSizeError(image.blob.size, place) ?? "This picture is too large.";
  }
  if (error.statusCode === "415") return TYPE_ERROR;
  return `Could not upload the ${place.name}. Check your connection, and that you're still signed in, then try again.`;
}

// Nobody can guess the address of a picture from this.
function makeFileName() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Uploads a picture from prepareImage to the user's own folder. `place` is one of the
// places in rules.js. Returns the address, or the message to show.
export async function uploadImage(supabase, { place, image, userId }) {
  const bucket = supabase.storage.from(place.bucket);
  const path = `${userId}/${makeFileName()}.${image.extension}`;
  const { error } = await bucket.upload(path, image.blob);

  if (error) {
    console.error(`Could not upload the ${place.name}:`, error.message);
    // Without an answer from the storage, the file could be there after all.
    if (!error.statusCode) bucket.remove([path]);
    return { error: getUploadError(error, image, place) };
  }
  return { url: bucket.getPublicUrl(path).data.publicUrl };
}

// Deletes a picture that isn't used any more. The database keeps it when something
// still shows it. When this fails, the picture just stays, so there is nothing to tell
// the user: the address goes to the log.
export async function deleteImage(supabase, place, url) {
  const bucket = supabase.storage.from(place.bucket);
  const bucketUrl = bucket.getPublicUrl("").data.publicUrl;

  // Google and GitHub accounts, and posts that were saved without the app, can have a
  // picture from another website.
  if (!url.startsWith(bucketUrl)) return;

  try {
    const path = decodeURI(url.slice(bucketUrl.length));
    const { data, error } = await bucket.remove([path]);
    if (error) throw error;
    if (data.length === 0) throw new Error("It is still in use, or not there.");
  } catch (error) {
    console.error(`Could not delete the ${place.name}:`, url, error.message);
  }
}
