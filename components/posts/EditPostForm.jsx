"use client";

import { useState, useTransition } from "react";
import { editPost } from "@/actions/postActions";
import LazyRichTextEditor from "@/components/LazyRichTextEditor";
import { callAction } from "@/lib/callAction";
import { getSnippet } from "@/lib/feed";
import { rememberEdit } from "@/lib/postChanges";
import { useReloadPage } from "@/lib/useReloadPage";
import { getPostBodyError } from "@/lib/validation";

const CONNECTION_ERROR =
  "Could not save your changes. Check your connection and try again.";

// Changes the text of a post. What was typed stays when it can't be saved.
export default function EditPostForm({ post, onClose }) {
  const [body, setBody] = useState(post.html);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const reloadPage = useReloadPage();

  function handleSubmit(e) {
    e.preventDefault();

    // Nothing changed, so the post shouldn't be marked as edited.
    if (body === post.html) {
      onClose();
      return;
    }

    const bodyError = getPostBodyError(body);
    setError(bodyError ?? "");
    if (bodyError) return;

    startTransition(async () => {
      const result = await callAction(
        () => editPost(post.id, body),
        CONNECTION_ERROR,
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      rememberEdit(post.id, getSnippet(body));

      // Together, so the form makes place for the new text and not for the old one.
      startTransition(() => {
        reloadPage();
        onClose();
      });
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <LazyRichTextEditor
        content={post.html}
        onChange={setBody}
        placeholder="Share your thoughts…"
        autoFocus
      />

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="h-9 px-4 text-sm font-medium rounded-xl text-mv-muted hover:text-mv-text transition-colors disabled:opacity-40"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="h-9 px-4 text-sm font-semibold rounded-xl bg-mv-primary text-mv-text hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
