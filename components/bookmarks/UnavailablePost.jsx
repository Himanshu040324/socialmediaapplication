import ContentLink from "@/components/navigation/ContentLink";
import TimeAgo from "@/components/TimeAgo";

const REASONS = {
  hidden: {
    title: "[blocked]",
    text: "You blocked the person who posted this. If you unblock them, it comes back.",
  },
  deleted: { title: "[deleted]", text: "This post was deleted by its author." },
  removed: { title: "[removed]", text: "This post was removed by a moderator." },
};

function getReason(post) {
  if (post.isHidden) return REASONS.hidden;
  return post.deleted_at ? REASONS.deleted : REASONS.removed;
}

// Takes the place of a bookmarked post that its author deleted, that a moderator removed, or
// whose author the user has blocked. `banner` goes above it.
export default function UnavailablePost({ post, banner, bookmarkButton }) {
  const { title, text } = getReason(post);

  return (
    <div className="bg-mv-surface border border-mv-border rounded-2xl overflow-hidden">
      {banner}

      <div className="p-4">
        {!post.isHidden && (
          <p className="mb-2 text-xs text-mv-dim">
            <ContentLink
              href={`/c/${post.communityName}`}
              className="font-bold text-mv-text hover:text-mv-accent transition-colors"
            >
              c/{post.communityName}
            </ContentLink>{" "}
            · <TimeAgo date={post.created_at} />
          </p>
        )}
        <h2 className="mb-2 text-sm font-semibold leading-snug tracking-tight text-mv-muted">
          {title}
        </h2>
        <p className="mb-2 text-xs leading-relaxed text-mv-muted">{text}</p>

        <div className="flex items-center gap-4">
          {post.deleted_at && post.commentCount > 0 && (
            <ContentLink
              href={`/post/${post.id}`}
              className="text-xs font-medium text-mv-muted hover:text-mv-accent transition-colors"
            >
              See the comments
            </ContentLink>
          )}
          {bookmarkButton}
        </div>
      </div>
    </div>
  );
}
