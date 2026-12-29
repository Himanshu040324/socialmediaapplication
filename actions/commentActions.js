"use server";

import { requireUser } from "@/lib/auth";
import { getCommentError, isUuid } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const EDIT_ERROR = "Could not save your changes. Please try again.";
const DELETE_ERROR = "Could not delete the comment. Please try again.";

// Changes the text of the user's own comment. The database checks that it is theirs.
export async function editComment(commentId, body) {
  await requireUser();

  if (!isUuid(commentId) || typeof body !== "string") return { error: EDIT_ERROR };
  const text = body.trim();
  const bodyError = getCommentError(text);
  if (bodyError) return { error: bodyError };

  const supabase = await createClient();
  const { error } = await supabase.rpc("edit_comment", {
    target_id: commentId,
    new_body: text,
  });

  if (error?.code === "PT404") {
    return { error: "You can no longer edit this comment." };
  }
  if (error) {
    console.error("Could not edit the comment:", error.message);
    return { error: EDIT_ERROR };
  }
  return { success: true };
}

// Deletes the user's own comment for good. Replies from other people stay. The
// database checks that the comment is theirs.
export async function deleteComment(commentId) {
  await requireUser();

  if (!isUuid(commentId)) return { error: DELETE_ERROR };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_comment", { target_id: commentId });

  if (error?.code === "PT404") {
    return { error: "This comment is already deleted. Reload the page." };
  }
  if (error) {
    console.error("Could not delete the comment:", error.message);
    return { error: DELETE_ERROR };
  }
  return { success: true };
}
