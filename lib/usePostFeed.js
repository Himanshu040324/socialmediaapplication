"use client";

import { getFeedPage } from "@/lib/feed";
import { applyLaterChanges, markLoaded } from "@/lib/postChanges";
import { usePagedList } from "@/lib/usePagedList";

// A list of posts that loads the next page when `loadMore` is called. `query` is
// the one that `firstPage` was loaded with (see lib/feed.js).
export function usePostFeed({ query, firstPage }) {
  const { items, changeItems, ...list } = usePagedList({
    // Another tab or filter is another list. Loading the page again is not, so that
    // people keep their place after a change.
    listKey: JSON.stringify(query),
    query,
    firstPage,
    loadPage: getFeedPage,
    markLoaded,
    applyLaterChanges,
  });

  // Shows a change to one post that has already been saved.
  function updatePost(postId, changes) {
    changeItems((posts) =>
      posts.map((post) => (post.id === postId ? { ...post, ...changes } : post)),
    );
  }

  return { ...list, posts: items, updatePost };
}
