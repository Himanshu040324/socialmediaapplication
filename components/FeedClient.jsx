"use client";

import Link from "next/link";
import ReloadAfterJoining from "@/components/communities/ReloadAfterJoining";
import PostCard from "@/components/posts/PostCard";
import PostList from "@/components/posts/PostList";
import SortTabs from "@/components/posts/SortTabs";
import { useFeedView } from "@/lib/useFeedView";
import { usePostFeed } from "@/lib/usePostFeed";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "joined", label: "Joined" },
];

// `hasJoined` is false when the "Joined" feed is empty because the user hasn't
// joined any community.
function getEmptyMessage(filter, hasJoined) {
  if (filter === "joined" && !hasJoined) {
    return {
      title: "You haven't joined any communities yet",
      text: "Join a few, and their posts will show up here.",
    };
  }
  if (filter === "joined") {
    return {
      title: "No posts yet",
      text: "The communities you've joined haven't posted anything yet.",
    };
  }
  return { title: "No posts yet", text: "Be the first to post something." };
}

function EmptyState({ filter, hasJoined }) {
  const { title, text } = getEmptyMessage(filter, hasJoined);

  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-14 h-14 rounded-2xl bg-mv-surface-2 border border-mv-border flex items-center justify-center mb-4">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M3 5h18M3 12h18M3 19h10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="text-mv-dim"
          />
        </svg>
      </div>
      <p className="text-mv-muted font-medium text-sm">{title}</p>
      <p className="text-mv-dim text-xs mt-1 max-w-xs">{text}</p>
      {filter === "joined" && (
        <Link
          href="/communities"
          className="mt-4 text-xs text-mv-accent border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors"
        >
          Browse communities
        </Link>
      )}
    </div>
  );
}

// `query` and `firstPage` are for usePostFeed.
export default function FeedClient({ view, query, firstPage, hasJoined }) {
  // Without `hasJoined`, the empty list would stay after joining a first community.
  const feed = usePostFeed({ query: { ...query, hasJoined }, firstPage });
  const { view: shownView, isPending, changeView } = useFeedView(view);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-sans">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-mv-text tracking-tight">Feed</h1>
        <div className="flex items-center bg-mv-surface-2 border border-mv-border rounded-xl p-1 gap-1">
          {FILTERS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={shownView.filter === value}
              onClick={() => changeView({ filter: value })}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all
                ${
                  shownView.filter === value
                    ? "bg-mv-surface text-mv-text border border-mv-border shadow-sm"
                    : "text-mv-dim hover:text-mv-muted"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <SortTabs sort={shownView.sort} onChange={(sort) => changeView({ sort })} />

      <PostList
        feed={feed}
        isPending={isPending}
        renderPost={(post) => <PostCard key={post.id} post={post} />}
        emptyState={<EmptyState filter={view.filter} hasJoined={hasJoined} />}
      />

      {!hasJoined && <ReloadAfterJoining pageData={firstPage} />}
    </div>
  );
}
