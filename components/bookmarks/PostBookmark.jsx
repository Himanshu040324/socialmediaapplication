"use client";

import BookmarkButton from "@/components/bookmarks/BookmarkButton";
import { useBookmark } from "@/lib/useBookmark";

// Adds a post to the user's bookmarks or removes it.
export default function PostBookmark({ post }) {
  return <BookmarkButton post={post} bookmark={useBookmark(post)} />;
}
