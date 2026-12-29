function LinkIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M5.5 8.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5L6.5 2.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M8.5 5.5a3.5 3.5 0 00-5 0L1.5 7.5a3.5 3.5 0 005 5l1-1"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// The text, image or link of a post from getPost in lib/posts.js.
export default function PostBody({ post }) {
  if (post.type === "image") {
    return (
      <img
        src={post.image_url}
        alt={post.title}
        className="w-full rounded-xl max-h-125 object-cover border border-mv-border"
      />
    );
  }

  if (post.type === "link") {
    return (
      <a
        href={post.link_url}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 text-sm text-mv-accent hover:text-mv-text transition-colors border border-mv-border hover:border-mv-primary bg-mv-surface-2 px-4 py-2 rounded-xl"
      >
        <LinkIcon />
        {post.link_url}
      </a>
    );
  }

  if (!post.html) return null;
  return (
    <div
      className="rich-text-content"
      dangerouslySetInnerHTML={{ __html: post.html }}
    />
  );
}
