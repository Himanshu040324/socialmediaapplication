"use client";

import { Bookmark } from "lucide-react";
import ErrorToast from "@/components/ErrorToast";

// "Save", or "Saved" for a post that is in the bookmarks. `bookmark` comes from
// useBookmark. PostBookmark is the same button for when nothing else needs that.
export default function BookmarkButton({ post, bookmark }) {
  const { isBookmarked, isSaving, toggle, error, clearError } = bookmark;
  const name = post.title ?? (post.isHidden ? "blocked post" : "removed post");

  function handleClick(event) {
    // The second click of a double click would undo the first one.
    if (isSaving || event.detail > 1) return;
    toggle();
  }

  // Not `disabled` while saving, or keyboard users would lose their place.
  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-disabled={isSaving}
        aria-label={
          isBookmarked ? `Saved, remove from bookmarks: ${name}` : `Save post: ${name}`
        }
        className={`-m-1.5 flex items-center gap-1 rounded-lg p-1.5 text-xs font-medium transition-colors hover:text-mv-accent aria-disabled:opacity-50
          ${isBookmarked ? "text-mv-accent" : "text-mv-muted"}`}
      >
        <Bookmark
          size={13}
          fill={isBookmarked ? "currentColor" : "none"}
          aria-hidden="true"
        />
        {isBookmarked ? "Saved" : "Save"}
      </button>
      <ErrorToast message={error} onDismiss={clearError} />
    </>
  );
}
