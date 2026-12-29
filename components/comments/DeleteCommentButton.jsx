"use client";

import { deleteComment } from "@/actions/commentActions";
import DeleteButton from "@/components/DeleteButton";
import { rememberCommentDeletion } from "@/lib/postChanges";

// Deletes the user's own comment, after asking whether they are sure.
export default function DeleteCommentButton({
  commentId,
  postId,
  onDeleted,
  className,
}) {
  function handleDeleted() {
    rememberCommentDeletion(postId);
    onDeleted(commentId);
  }

  return (
    <DeleteButton
      type="comment"
      description="Its text and your name are erased, and this can't be undone. Any replies stay."
      onDelete={() => deleteComment(commentId)}
      onDeleted={handleDeleted}
      className={className}
    />
  );
}
