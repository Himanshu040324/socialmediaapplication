"use client";

import { useState } from "react";
import { editComment } from "@/actions/commentActions";
import EditForm from "@/components/EditForm";
import { getCommentError } from "@/lib/validation";

// Starts with the cursor at the end of the text.
function focusAtEnd(field) {
  if (!field) return;
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
}

// Changes the text of a comment.
export default function EditCommentForm({ comment, onClose }) {
  const [body, setBody] = useState(comment.body);

  return (
    <EditForm
      value={body.trim()}
      savedValue={comment.body}
      getError={getCommentError}
      onSave={(text) => editComment(comment.id, text)}
      onClose={onClose}
    >
      <textarea
        ref={focusAtEnd}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        aria-label="Edit your comment"
        rows={3}
        className="w-full bg-mv-surface-2 border border-mv-border rounded-xl px-4 py-2.5 text-sm text-mv-text outline-none font-sans focus:border-mv-primary transition-colors resize-y leading-relaxed"
      />
    </EditForm>
  );
}
