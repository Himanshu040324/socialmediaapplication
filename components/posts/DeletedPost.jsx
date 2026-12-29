import TimeAgo from "@/components/TimeAgo";

// What is left of a post after its author deleted it.
export default function DeletedPost({ post }) {
  return (
    <div className="mb-4 rounded-2xl border border-mv-border bg-mv-surface p-6">
      <p className="mb-3 text-xs text-mv-dim">
        Posted <TimeAgo date={post.created_at} />
      </p>
      <h1 className="mb-2 text-xl font-bold leading-snug tracking-tight text-mv-dim">
        {post.title}
      </h1>
      <p className="text-sm text-mv-muted">This post was deleted by its author.</p>
    </div>
  );
}
