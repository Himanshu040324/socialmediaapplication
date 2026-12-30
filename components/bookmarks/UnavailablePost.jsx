import Link from "next/link";
import TimeAgo from "@/components/TimeAgo";

// Takes the place of a bookmarked post that its author deleted or a moderator removed.
// `banner` goes above it.
export default function UnavailablePost({ post, banner, bookmarkButton }) {
  const isDeleted = post.deleted_at !== null;

  return (
    <div className="bg-mv-surface border border-mv-border rounded-2xl overflow-hidden">
      {banner}

      <div className="p-4">
        <p className="mb-2 text-xs text-mv-dim">
          <Link
            href={`/c/${post.communityName}`}
            className="font-bold text-mv-text hover:text-mv-accent transition-colors"
          >
            c/{post.communityName}
          </Link>{" "}
          · <TimeAgo date={post.created_at} />
        </p>
        <h2 className="mb-2 text-sm font-semibold leading-snug tracking-tight text-mv-muted">
          {isDeleted ? "[deleted]" : "[removed]"}
        </h2>
        <p className="mb-2 text-xs leading-relaxed text-mv-muted">
          {isDeleted
            ? "This post was deleted by its author."
            : "This post was removed by a moderator."}
        </p>

        <div className="flex items-center gap-4">
          {isDeleted && post.commentCount > 0 && (
            <Link
              href={`/post/${post.id}`}
              className="text-xs font-medium text-mv-muted hover:text-mv-accent transition-colors"
            >
              See the comments
            </Link>
          )}
          {bookmarkButton}
        </div>
      </div>
    </div>
  );
}
