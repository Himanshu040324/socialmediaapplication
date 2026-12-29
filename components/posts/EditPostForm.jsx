"use client";

import { useState } from "react";
import { editPost } from "@/actions/postActions";
import EditForm from "@/components/EditForm";
import LazyRichTextEditor from "@/components/LazyRichTextEditor";
import { getSnippet } from "@/lib/feed";
import { rememberEdit } from "@/lib/postChanges";
import { getPostBodyError } from "@/lib/validation";

// Changes the text of a post.
export default function EditPostForm({ post, onClose }) {
  const [body, setBody] = useState(post.html);

  return (
    <EditForm
      value={body}
      savedValue={post.html}
      getError={getPostBodyError}
      onSave={(text) => editPost(post.id, text)}
      onSaved={(text) => rememberEdit(post.id, getSnippet(text))}
      onClose={onClose}
    >
      <LazyRichTextEditor
        content={post.html}
        onChange={setBody}
        placeholder="Share your thoughts…"
        autoFocus
      />
    </EditForm>
  );
}
