"use server";

import { requireUser } from "@/lib/auth";
import { getRateLimitError } from "@/lib/rateLimits";
import { isUuid } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const ADD_ERROR = "Could not save the post. Please try again.";
const REMOVE_ERROR = "Could not remove the post from your bookmarks. Please try again.";

// The code of an error from the database when the post isn't there.
const POST_GONE_CODE = "23503";

// Saving a post twice is fine, for example when it was already saved in another tab. It
// keeps its place in the list then.
export async function addBookmark(postId) {
  const user = await requireUser();

  if (!isUuid(postId)) return { error: ADD_ERROR };

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookmarks")
    .upsert(
      { user_id: user.id, post_id: postId },
      { onConflict: "user_id,post_id", ignoreDuplicates: true },
    );

  if (error?.code === POST_GONE_CODE) return { error: "This post no longer exists." };
  const limitError = getRateLimitError(error);
  if (limitError) return { error: limitError };
  if (error) {
    console.error("Could not save the bookmark:", error.message);
    return { error: ADD_ERROR };
  }
  return { success: true };
}

// Removing a post that isn't in the bookmarks is fine too.
export async function removeBookmark(postId) {
  const user = await requireUser();

  if (!isUuid(postId)) return { error: REMOVE_ERROR };

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", user.id)
    .eq("post_id", postId);

  if (error) {
    console.error("Could not remove the bookmark:", error.message);
    return { error: REMOVE_ERROR };
  }
  return { success: true };
}
