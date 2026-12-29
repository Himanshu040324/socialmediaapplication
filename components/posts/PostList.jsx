import LoadMore from "@/components/posts/LoadMore";

// Shows a list from usePostFeed. `isPending` dims it while another one is on its
// way.
export default function PostList({ feed, renderPost, emptyState, isPending = false }) {
  const { posts, hasMore, status, loadMore } = feed;
  const isEmpty = posts.length === 0 && !hasMore;

  return (
    <div
      aria-busy={isPending}
      className={`transition-opacity ${isPending ? "opacity-50" : ""}`}
    >
      {isEmpty ? (
        emptyState
      ) : (
        <>
          <div className="space-y-3">{posts.map(renderPost)}</div>
          <LoadMore status={status} hasMore={hasMore} onLoadMore={loadMore} />
        </>
      )}
    </div>
  );
}
