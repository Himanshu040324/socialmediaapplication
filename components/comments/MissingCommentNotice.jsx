import { getCommentAnchor } from "@/lib/commentLink";

// For a link to a comment that isn't on the post's page. It has the id of that comment, so
// the browser goes to the top of the post instead of staying where it was.
export default function MissingCommentNotice({ commentId }) {
  return (
    <p
      id={getCommentAnchor(commentId)}
      className="mb-4 scroll-mt-26 rounded-xl border border-mv-border bg-mv-surface px-4 py-2.5 text-xs font-medium text-mv-muted"
    >
      The comment you came for isn&apos;t here. It may have been deleted.
    </p>
  );
}
