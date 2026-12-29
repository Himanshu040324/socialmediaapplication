import { POST_IMAGES } from "@/lib/images/rules";
import { deleteImage, uploadImage } from "@/lib/images/storage";

// Saves a new post and, for an image post, uploads its image first. `image` comes from
// useImageChoice, or is null. When nothing is saved, the image doesn't stay behind.
//
// Returns the `id` of the post, the `imageError` to show, or the database's `error`.
// None of these means that the person left while the image was uploading.
export async function savePost(supabase, { post, image, hasLeft }) {
  let imageUrl = null;

  if (image) {
    const { url, error } = await uploadImage(supabase, {
      place: POST_IMAGES,
      image,
      userId: post.author_id,
    });
    if (error) return { imageError: error };
    imageUrl = url;

    if (hasLeft()) {
      await deleteImage(supabase, POST_IMAGES, imageUrl);
      return {};
    }
  }

  const { data, error } = await supabase
    .from("posts")
    .insert({ ...post, image_url: imageUrl })
    .select("id")
    .single();

  if (error) {
    // Without a code there was no answer, so the post could exist and show the image.
    if (imageUrl && error.code) await deleteImage(supabase, POST_IMAGES, imageUrl);
    return { error };
  }
  return { id: data.id };
}
