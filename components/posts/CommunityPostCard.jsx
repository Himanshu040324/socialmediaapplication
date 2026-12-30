import ModMenu from "@/components/ModMenu";
import PostCard from "@/components/posts/PostCard";

function PinnedBanner() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-1.5 border-b border-mv-primary/20 bg-mv-primary/5">
      <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
        <path
          d="M9 1L13 5l-4 4-2-1-3 3H2v-2l3-3-1-2 4-4z"
          stroke="var(--mv-primary)"
          strokeWidth="1.2"
          strokeLinejoin="round"
          fill="var(--mv-primary)"
        />
      </svg>
      <span
        className="text-xs font-semibold"
        style={{ color: "var(--mv-primary)" }}
      >
        Pinned
      </span>
    </div>
  );
}

function RemovedBanner() {
  return (
    <div className="flex items-center gap-1.5 px-4 py-1.5 border-b border-red-500/20 bg-red-500/5">
      <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
        <circle cx="7" cy="7" r="5.5" stroke="#f87171" strokeWidth="1.2" />
        <path
          d="M4.5 7h5"
          stroke="#f87171"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
      </svg>
      <span className="text-xs font-semibold text-red-400">
        Removed — only visible to mods
      </span>
    </div>
  );
}

// How the card looks for each state of a post.
const LOOKS = {
  removed: {
    banner: <RemovedBanner />,
    className: "border-red-500/20 hover:border-red-500/20 opacity-60",
  },
  pinned: {
    banner: <PinnedBanner />,
    className: "border-mv-primary/40 hover:border-mv-primary/60",
  },
  normal: { banner: null, className: "" },
};

function getLook(post) {
  if (post.is_removed) return LOOKS.removed;
  if (post.is_pinned) return LOOKS.pinned;
  return LOOKS.normal;
}

// A post on its community's own page. Moderators also get the menu to pin or
// remove it, which calls `onPostChanged` with what changed. `canBan` says whether they can
// ban the author too.
export default function CommunityPostCard({
  post,
  community,
  isMod,
  canBan,
  readOnly,
  onPostChanged,
}) {
  const { banner, className } = getLook(post);

  return (
    <PostCard
      post={post}
      showCommunity={false}
      readOnly={readOnly}
      banner={banner}
      className={className}
      actions={
        isMod && (
          <ModMenu
            type="post"
            targetId={post.id}
            targetAuthorId={post.author_id}
            targetAuthorName={post.authorName}
            communityId={community.id}
            communityName={community.name}
            isPinned={post.is_pinned}
            isRemoved={post.is_removed}
            canBan={canBan}
            onRemoved={(id, removed) => onPostChanged(id, { is_removed: removed })}
            onPinToggled={(id, pinned) => onPostChanged(id, { is_pinned: pinned })}
          />
        )
      }
    />
  );
}
