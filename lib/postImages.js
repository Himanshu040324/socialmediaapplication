const BUCKET = "post-images";

// Deletes the file of an image after its post was deleted. The post is gone by
// then, so when this fails the address goes to the log, to delete the file by hand.
export async function deletePostImage(supabase, imageUrl) {
  const bucket = supabase.storage.from(BUCKET);
  const bucketUrl = bucket.getPublicUrl("").data.publicUrl;

  // A post that was saved without the app can have an image from another website.
  if (!imageUrl.startsWith(bucketUrl)) return;

  try {
    const path = decodeURI(imageUrl.slice(bucketUrl.length));
    const { data, error } = await bucket.remove([path]);
    if (error) throw error;
    if (data.length === 0) throw new Error("The file wasn't found.");
  } catch (error) {
    console.error("Could not delete the image of a post:", imageUrl, error.message);
  }
}
