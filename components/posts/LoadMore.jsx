"use client";

import { useEffect, useEffectEvent, useRef } from "react";

// How far below the screen the end of the list may be when the next page loads.
const LOAD_AHEAD = "600px";

function getMessage(status, hasMore) {
  if (status === "loading") return "Loading more posts…";
  if (status === "error") {
    return "Could not load the posts. Check your connection and try again.";
  }
  return hasMore ? "" : "You're all caught up";
}

// The end of a list of posts. The next page loads when it gets close to the
// screen, and the button does the same for people who don't scroll. After an
// error, only the button tries again.
export default function LoadMore({ status, hasMore, onLoadMore }) {
  const endRef = useRef(null);
  const loadMore = useEffectEvent(onLoadMore);
  const isWaiting = hasMore && status === "idle";

  // Starts again after every page: when that page was too short to push the end
  // away, nothing else would tell that it is still close.
  useEffect(() => {
    if (!isWaiting) return;

    const observer = new IntersectionObserver(
      ([end]) => {
        if (end.isIntersecting) loadMore();
      },
      { rootMargin: `0px 0px ${LOAD_AHEAD} 0px` },
    );
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [isWaiting]);

  return (
    <div ref={endRef} className="flex flex-col items-center gap-3 py-8">
      <p
        role="status"
        className={`text-xs ${status === "error" ? "text-red-400" : "text-mv-dim"}`}
      >
        {getMessage(status, hasMore)}
      </p>
      {/* Not `disabled` while loading, or keyboard users would lose their place. */}
      {hasMore && (
        <button
          type="button"
          onClick={onLoadMore}
          aria-disabled={status === "loading"}
          className="text-xs font-semibold text-mv-accent border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors aria-disabled:opacity-50"
        >
          {status === "error" ? "Try again" : "Load more"}
        </button>
      )}
    </div>
  );
}
