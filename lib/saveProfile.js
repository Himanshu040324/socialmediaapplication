import { AVATARS, BANNERS } from "@/lib/images/rules";
import { deleteImage, uploadImage } from "@/lib/images/storage";

const SAVE_ERROR = "Failed to save. Please try again.";

const PICTURES = [
  { place: AVATARS, column: "avatar_url" },
  { place: BANNERS, column: "banner_url" },
];

function deleteImages(supabase, images) {
  return Promise.all(images.map(({ place, url }) => deleteImage(supabase, place, url)));
}

// `newImages` has a picture from useImageChoice for each bucket that gets a new one.
async function uploadImages(supabase, { userId, newImages }) {
  const uploaded = [];
  for (const { place, column } of PICTURES) {
    const image = newImages[place.bucket];
    if (!image) continue;

    const { url, error } = await uploadImage(supabase, { place, image, userId });
    if (error) return { uploaded, error };
    uploaded.push({ place, column, url });
  }
  return { uploaded };
}

// Saves the user's own profile and then deletes the pictures that were replaced. A
// picture without a new one isn't saved again, because it could have been replaced in
// another tab. Returns the saved profile, the message to show, or neither when the
// person left while the pictures were uploading.
export async function saveProfile(supabase, { userId, bio, newImages, hasLeft }) {
  const { uploaded, error } = await uploadImages(supabase, { userId, newImages });
  if (error || hasLeft()) {
    await deleteImages(supabase, uploaded);
    return { error };
  }

  const { data: before, error: readError } = await supabase
    .from("profiles")
    .select("avatar_url, banner_url")
    .eq("id", userId)
    .single();
  if (readError) {
    console.error("Could not read the profile:", readError.message);
    await deleteImages(supabase, uploaded);
    return { error: SAVE_ERROR };
  }

  const newUrls = Object.fromEntries(uploaded.map(({ column, url }) => [column, url]));
  const { data: profile, error: saveError } = await supabase
    .from("profiles")
    .update({ bio: bio.trim() || null, ...newUrls })
    .eq("id", userId)
    .select("bio, avatar_url, banner_url")
    .single();
  if (saveError) {
    console.error("Could not save the profile:", saveError.message);
    // Without a code there was no answer, so the new pictures could be in use.
    if (saveError.code) await deleteImages(supabase, uploaded);
    return { error: SAVE_ERROR };
  }

  const replaced = uploaded
    .map(({ place, column }) => ({ place, url: before[column] }))
    .filter(({ url }) => url);
  await deleteImages(supabase, replaced);
  return { profile };
}
