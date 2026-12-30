"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FlairBadge from "@/components/FlairBadge";
import ContentLink from "@/components/navigation/ContentLink";
import TimeAgo from "@/components/TimeAgo";
import VoteButtons from "@/components/VoteButtons";
import PersonMenuButton from "@/components/blocks/PersonMenuButton";
import PostBookmark from "@/components/bookmarks/PostBookmark";
import BlockedPost from "@/components/posts/BlockedPost";
import ShareButton from "@/components/posts/ShareButton";
import { cn } from "@/lib/utils";

function Dot() {
  return <span className="text-mv-dim text-xs">·</span>;
}

function LinkPill({ url }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-mv-accent border border-mv-border bg-mv-surface-2 px-3 py-1 rounded-lg mb-2 max-w-full sm:max-w-xs">
      <svg width="11" height="11" viewBox="0 0 14 14" fill="none" className="shrink-0">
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
      <span className="truncate">{url}</span>
    </span>
  );
}

function CommentCount({ count }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-mv-dim">
      <svg width="12" height="12" viewBox="0 0 13 13" fill="none">
        <path
          d="M1 1h11v8H7.5L5 12V9H1V1z"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
      </svg>
      <span>
        {count}{" "}
        {/* On very small phones, the word would push the last button to a second line. */}
        <span className="max-[22.5rem]:sr-only">
          {count === 1 ? "comment" : "comments"}
        </span>
      </span>
    </div>
  );
}

// The votes on the left, and the post next to them.
function OpenPost({
  post,
  showCommunity,
  showAuthor,
  hasPersonMenu,
  readOnly,
  bookmarkButton,
  actions,
}) {
  const router = useRouter();

  return (
    <div className="flex">
      <VoteButtons
        postId={post.id}
        initialScore={post.score}
        initialVote={post.userVote}
        readOnly={readOnly}
      />

      <div
        className="flex-1 p-4 min-w-0 cursor-pointer group"
        onClick={() => router.push(`/post/${post.id}`)}
      >
        {/* Meta row */}
        <div
          className={cn(
            "flex items-center gap-2 flex-wrap mb-2",
            hasPersonMenu && "pr-7",
          )}
        >
          {showCommunity && (
            <>
              <ContentLink
                href={`/c/${post.communityName}`}
                onClick={(e) => e.stopPropagation()}
                className="text-xs font-bold text-mv-text hover:text-mv-accent transition-colors"
              >
                c/{post.communityName}
              </ContentLink>
              <Dot />
            </>
          )}
          {showAuthor && (
            <>
              <span className="text-xs text-mv-dim">
                u/
                <span className="text-mv-accent font-medium">
                  {post.authorName ?? "deleted"}
                </span>
              </span>
              <Dot />
            </>
          )}
          <span className="text-xs text-mv-dim">
            <TimeAgo date={post.created_at} />
          </span>

          {post.flair && (
            <>
              <Dot />
              <div className="min-w-0" onClick={(e) => e.stopPropagation()}>
                <FlairBadge
                  name={post.flair.name}
                  color={post.flair.color}
                  size="xs"
                />
              </div>
            </>
          )}

          {post.type !== "text" && (
            <span className="ml-auto text-xs font-semibold text-mv-primary bg-mv-primary/10 border border-mv-primary/20 rounded px-2 py-0.5 uppercase tracking-wider">
              {post.type}
            </span>
          )}
        </div>

        <h2 className="text-sm font-semibold text-mv-text leading-snug tracking-tight mb-2 group-hover:text-mv-accent transition-colors">
          {post.title}
        </h2>

        {post.type === "image" && post.image_url && (
          <img
            src={post.image_url}
            alt={post.title}
            className="w-full rounded-xl max-h-72 object-cover border border-mv-border mb-2"
          />
        )}

        {post.type === "text" && post.snippet && (
          <p className="text-xs text-mv-muted leading-relaxed line-clamp-2 mb-2">
            {post.snippet}
          </p>
        )}

        {post.type === "link" && post.link_url && (
          <LinkPill url={post.link_url} />
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <CommentCount count={post.commentCount} />
            <div onClick={(e) => e.stopPropagation()}>
              {bookmarkButton ?? <PostBookmark post={post} />}
            </div>
            {!post.is_removed && (
              <div onClick={(e) => e.stopPropagation()}>
                <ShareButton post={post} />
              </div>
            )}
          </div>
          {actions && (
            <div onClick={(e) => e.stopPropagation()}>{actions}</div>
          )}
        </div>
      </div>
    </div>
  );
}

// A post in a list, made by toPost in lib/feed.js. `banner` goes above the post
// and `actions` in the bottom right corner. `bookmarkButton` takes the place of the
// usual Save button. `readOnly` turns voting off. A post by someone the user has blocked is
// closed until they open it.
export default function PostCard({
  post,
  showCommunity = true,
  showAuthor = true,
  readOnly = false,
  banner = null,
  bookmarkButton = null,
  actions = null,
  className,
}) {
  const [isShown, setIsShown] = useState(false);
  const contentRef = useRef(null);
  const hasPersonMenu = showAuthor && !post.isOwn && post.authorName !== null;

  function handleShow() {
    setIsShown(true);
    // The button that has the focus goes away.
    contentRef.current.focus();
  }

  return (
    <div
      className={cn(
        "bg-mv-surface border border-mv-border rounded-2xl overflow-hidden hover:border-mv-primary/30 transition-colors",
        className,
      )}
    >
      {banner}

      <div ref={contentRef} tabIndex={-1} className="relative outline-none">
        {post.author_is_blocked && !isShown ? (
          <BlockedPost post={post} bookmarkButton={bookmarkButton} onShow={handleShow} />
        ) : (
          <OpenPost
            post={post}
            showCommunity={showCommunity}
            showAuthor={showAuthor}
            hasPersonMenu={hasPersonMenu}
            readOnly={readOnly}
            bookmarkButton={bookmarkButton}
            actions={actions}
          />
        )}
        {hasPersonMenu && (
          <PersonMenuButton
            person={{ id: post.author_id, name: post.authorName }}
            isBlocked={post.author_is_blocked}
            className="absolute right-2.5 top-2.5"
          />
        )}
      </div>
    </div>
  );
}
