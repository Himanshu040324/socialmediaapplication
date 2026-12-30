"use client";

import { useState, useTransition } from "react";
import { addBookmark, removeBookmark } from "@/actions/bookmarkActions";
import { callAction } from "@/lib/callAction";
import { isBookmarkedNow, rememberBookmark } from "@/lib/postChanges";

// A request also ends this way when the user has been signed out in the meantime, and
// then reloading takes them to the login page.
const CONNECTION_ERROR =
  "Could not save the change. Check your connection, reload the page and try again.";

// Whether a post is in the user's bookmarks. A change shows at once and is undone with a
// message when it can't be saved.
export function useBookmark(post) {
  const [isBookmarked, setIsBookmarked] = useState(() => isBookmarkedNow(post));
  const [error, setError] = useState("");
  const [isSaving, startTransition] = useTransition();

  // Also remembered before it is saved, because the user can go to another page and back
  // in the meantime.
  function show(value) {
    setIsBookmarked(value);
    rememberBookmark(post.id, value);
  }

  function toggle() {
    const previous = isBookmarked;
    const save = previous ? removeBookmark : addBookmark;

    setError("");
    show(!previous);

    startTransition(async () => {
      const result = await callAction(() => save(post.id), CONNECTION_ERROR);
      if (result.error) {
        show(previous);
        setError(result.error);
      }
    });
  }

  return { isBookmarked, isSaving, toggle, error, clearError: () => setError("") };
}
