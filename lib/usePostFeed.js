"use client";

import { useEffect, useRef, useState } from "react";
import { getFeedPage } from "@/lib/feed";
import { applyLaterChanges, markLoaded } from "@/lib/postChanges";
import { createClient } from "@/utils/supabase/client";

// Every list as it was last shown, by the first page that the server sent. Back
// and Forward show that same first page again, so the posts below it return too
// and the browser can scroll to the same place. A new visit gets a new first page.
const shownFeeds = new WeakMap();

function openFeed(feedKey, firstPage) {
  const shown = shownFeeds.get(firstPage);
  const { cursor, hasMore } = shown ?? firstPage;

  return {
    feedKey,
    cursor,
    hasMore,
    posts: shown ? applyLaterChanges(shown.posts) : markLoaded(firstPage.posts),
    status: !shown && firstPage.failed ? "error" : "idle",
  };
}

// A post can move down while someone scrolls, and then it is in a later page too.
function addNewPosts(posts, morePosts) {
  const shownIds = new Set(posts.map((post) => post.id));
  return [...posts, ...markLoaded(morePosts.filter(({ id }) => !shownIds.has(id)))];
}

// A list of posts that loads the next page when `loadMore` is called. `query` is
// the one that `firstPage` was loaded with (see lib/feed.js). `status` is "idle",
// "loading" or "error".
export function usePostFeed({ query, firstPage }) {
  const feedKey = JSON.stringify(query);
  const [feed, setFeed] = useState(() => openFeed(feedKey, firstPage));
  const requestRef = useRef(null);

  // Another tab or filter was chosen.
  if (feed.feedKey !== feedKey) setFeed(openFeed(feedKey, firstPage));

  useEffect(() => {
    shownFeeds.set(firstPage, feed);
  }, [firstPage, feed]);

  // Stops a request for a list that is no longer shown.
  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [feedKey]);

  // Changes the list, unless another one has taken its place in the meantime.
  function changeFeed(getChanges) {
    setFeed((current) =>
      current.feedKey === feedKey ? { ...current, ...getChanges(current) } : current,
    );
  }

  async function loadMore() {
    if (requestRef.current || !feed.hasMore) return;

    const request = new AbortController();
    requestRef.current = request;
    changeFeed(() => ({ status: "loading" }));

    const page = await getFeedPage(createClient(), query, {
      cursor: feed.cursor,
      signal: request.signal,
    }).catch((error) => ({ error }));

    if (request.signal.aborted) return;
    requestRef.current = null;

    if (page.error) {
      console.error(page.error.message);
      changeFeed(() => ({ status: "error" }));
      return;
    }

    changeFeed(({ posts }) => ({
      posts: addNewPosts(posts, page.posts),
      cursor: page.cursor,
      hasMore: page.hasMore,
      status: "idle",
    }));
  }

  // Shows a change to one post that has already been saved.
  function updatePost(postId, changes) {
    changeFeed(({ posts }) => ({
      posts: posts.map((post) =>
        post.id === postId ? { ...post, ...changes } : post,
      ),
    }));
  }

  return {
    posts: feed.posts,
    hasMore: feed.hasMore,
    status: feed.status,
    loadMore,
    updatePost,
  };
}
