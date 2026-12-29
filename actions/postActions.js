"use server";

import { requireUser } from "@/lib/auth";
import { POST_IMAGES } from "@/lib/images/rules";
import { deleteImage } from "@/lib/images/storage";
import { getPostBodyError, isUuid } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const EDIT_ERROR = "Could not save your changes. Please try again.";
const DELETE_ERROR = "Could not delete the post. Please try again.";

// Changes the text of the user's own post. The database checks that it is theirs.
export async function editPost(postId, body) {
  await requireUser();

  if (!isUuid(postId) || typeof body !== "string") return { error: EDIT_ERROR };
  const bodyError = getPostBodyError(body);
  if (bodyError) return { error: bodyError };

  const supabase = await createClient();
  const { error } = await supabase.rpc("edit_post", {
    target_id: postId,
    new_body: body,
  });

  if (error?.code === "PT404") return { error: "You can no longer edit this post." };
  if (error) {
    console.error("Could not edit the post:", error.message);
    return { error: EDIT_ERROR };
  }
  return { success: true };
}

// Deletes the user's own post for good. Its comments stay. The database checks that
// the post is theirs.
export async function deletePost(postId) {
  await requireUser();

  if (!isUuid(postId)) return { error: DELETE_ERROR };

  const supabase = await createClient();
  const { data: imageUrl, error } = await supabase.rpc("delete_post", {
    target_id: postId,
  });

  if (error?.code === "PT404") {
    return { error: "This post is already deleted. Reload the page." };
  }
  if (error) {
    console.error("Could not delete the post:", error.message);
    return { error: DELETE_ERROR };
  }

  if (imageUrl) await deleteImage(supabase, POST_IMAGES, imageUrl);
  return { success: true };
}
