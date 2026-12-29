"use client";

import { deletePost } from "@/actions/postActions";
import DeleteButton from "@/components/DeleteButton";
import { rememberDeletion } from "@/lib/postChanges";

// Deletes the user's own post, after asking whether they are sure.
export default function DeletePostButton({ postId, className }) {
  return (
    <DeleteButton
      type="post"
      description="Its content and your name are erased, and this can't be undone. The comments stay."
      onDelete={() => deletePost(postId)}
      onDeleted={() => rememberDeletion(postId)}
      className={className}
    />
  );
}
