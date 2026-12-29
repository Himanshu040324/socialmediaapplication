import { AVATARS, BANNERS, getSizeError, POST_IMAGES, TYPE_ERROR } from "@/lib/images/rules";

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

// How many files to ask the storage for, or to delete, at once.
const BATCH_SIZE = 100;
const DELETE_TRIES = 3;

async function listFolder(bucket, folder) {
  const paths = [];
  let batch;
  do {
    const { data, error } = await bucket.list(folder, {
      limit: BATCH_SIZE,
      offset: paths.length,
    });
    if (error) throw error;
    batch = data;
    paths.push(...batch.map(({ name }) => `${folder}/${name}`));
  } while (batch.length === BATCH_SIZE);
  return paths;
}

async function deleteFolder(bucket, folder) {
  const paths = await listFolder(bucket, folder);
  for (let start = 0; start < paths.length; start += BATCH_SIZE) {
    const { error } = await bucket.remove(paths.slice(start, start + BATCH_SIZE));
    if (error) throw error;
  }
}

// Deletes all pictures of someone whose account is gone. The database keeps the ones that
// a post or an open report still shows. Returns whether it worked. There is no other
// chance to do this, so it tries more than once.
export async function deleteAllImages(supabase, userId) {
  async function deleteFrom(place) {
    for (let tries = 1; tries <= DELETE_TRIES; tries += 1) {
      try {
        await deleteFolder(supabase.storage.from(place.bucket), userId);
        return true;
      } catch (error) {
        console.error(`Could not delete the folder ${place.bucket}/${userId}:`, error.message);
      }
    }
    return false;
  }

  const results = await Promise.all([AVATARS, BANNERS, POST_IMAGES].map(deleteFrom));
  return results.every(Boolean);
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
