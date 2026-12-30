// Takes the place of a post in a list whose author the user has blocked. They get to see
// this when they moderate the community, and until the list is loaded again.
export default function BlockedPost({ post, bookmarkButton, onShow }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4 pl-4 pr-12">
      <p className="min-w-0 text-xs text-mv-muted wrap-anywhere">
        You blocked u/{post.authorName}.
      </p>
      <button
        type="button"
        onClick={onShow}
        className="text-xs font-medium text-mv-accent transition-colors hover:text-mv-text"
      >
        Show post
      </button>
      {bookmarkButton}
    </div>
  );
}
