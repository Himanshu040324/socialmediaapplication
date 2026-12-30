"use client";

import BookmarkButton from "@/components/bookmarks/BookmarkButton";
import UnavailablePost from "@/components/bookmarks/UnavailablePost";
import PostCard from "@/components/posts/PostCard";
import { useBookmark } from "@/lib/useBookmark";

function RemovedBanner() {
  return (
    <p className="border-b border-mv-border bg-mv-surface-2 px-4 py-1.5 text-xs font-semibold text-mv-muted">
      Removed from your bookmarks
    </p>
  );
}

// A post in the list of bookmarks. One that the user removes stays until they leave the
// page, so that they can save it again after a wrong click.
export default function BookmarkedPost({ post }) {
  const bookmark = useBookmark(post);
  const isUnavailable = post.isHidden || post.deleted_at || post.is_removed;
  const Card = isUnavailable ? UnavailablePost : PostCard;

  return (
    <Card
      post={post}
      banner={bookmark.isBookmarked ? null : <RemovedBanner />}
      bookmarkButton={<BookmarkButton post={post} bookmark={bookmark} />}
    />
  );
}
