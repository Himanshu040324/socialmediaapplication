"use client";

import Link from "next/link";
import { Bookmark } from "lucide-react";
import BookmarkedPost from "@/components/bookmarks/BookmarkedPost";
import PostList from "@/components/posts/PostList";
import { usePostFeed } from "@/lib/usePostFeed";

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-mv-surface-2 border border-mv-border flex items-center justify-center mb-4">
        <Bookmark size={24} strokeWidth={1.5} className="text-mv-dim" aria-hidden="true" />
      </div>
      <p className="text-mv-muted font-medium text-sm">No bookmarks yet</p>
      <p className="text-mv-muted text-xs mt-1 max-w-xs">
        Press Save on a post, and it will show up here.
      </p>
      <Link
        href="/feed"
        className="mt-4 text-xs text-mv-accent border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors"
      >
        Go to the feed
      </Link>
    </div>
  );
}

// `query` and `firstPage` are for usePostFeed.
export default function BookmarksPage({ query, firstPage }) {
  const feed = usePostFeed({ query, firstPage });

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-sans">
      <h1 className="text-xl font-bold text-mv-text tracking-tight">Bookmarks</h1>
      <p className="mt-1 mb-6 text-xs text-mv-muted">
        The posts you saved, last saved first. Only you can see this list.
      </p>

      <PostList
        feed={feed}
        renderPost={(post) => <BookmarkedPost key={post.id} post={post} />}
        emptyState={<EmptyState />}
      />
    </div>
  );
}
