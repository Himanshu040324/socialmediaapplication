"use client";

import { useState } from "react";
import FlairBadge from "@/components/FlairBadge";
import ContentLink from "@/components/navigation/ContentLink";
import TimeAgo from "@/components/TimeAgo";
import VoteButtons from "@/components/VoteButtons";
import PersonMenuButton from "@/components/blocks/PersonMenuButton";
import PostBookmark from "@/components/bookmarks/PostBookmark";
import DeletePostButton from "@/components/posts/DeletePostButton";
import EditPostForm from "@/components/posts/EditPostForm";
import PostBody from "@/components/posts/PostBody";
import ShareButton from "@/components/posts/ShareButton";
import ReportButton from "@/components/reports/ReportButton";

const OWNER_BUTTON =
  "text-xs font-medium text-mv-dim hover:text-mv-accent transition-colors disabled:pointer-events-none disabled:opacity-40";

function Dot() {
  return <span className="text-mv-dim text-xs">·</span>;
}

// A post from getPost in lib/posts.js, on its own page. Everyone can save and share it
// here. Its author can also edit and delete it, and other people can report it or block the
// author. `readOnly` is for people who are banned from the community.
export default function PostDetail({ post, viewerId, commentCount, readOnly }) {
  const [isEditing, setIsEditing] = useState(false);
  const isOwn = post.author_id === viewerId;
  const hasPersonMenu = !isOwn && post.authorName !== null;
  const canEdit = isOwn && post.type === "text" && !post.is_removed && !readOnly;

  return (
    <div
      className={`bg-mv-surface border rounded-2xl overflow-hidden mb-4
        ${post.is_removed ? "border-red-500/20 opacity-80" : "border-mv-border"}`}
    >
      <div className="relative flex gap-0">
        <VoteButtons
          postId={post.id}
          initialScore={post.score}
          initialVote={post.userVote}
          readOnly={readOnly}
        />

        <div className="flex-1 p-4 md:p-6 min-w-0">
          {/* Meta */}
          <div
            className={`flex items-center gap-2 flex-wrap mb-3 ${hasPersonMenu ? "pr-7" : ""}`}
          >
            <ContentLink
              href={`/c/${post.community.name}`}
              className="text-xs font-bold text-mv-text hover:text-mv-accent transition-colors"
            >
              c/{post.community.name}
            </ContentLink>
            <Dot />
            <span className="text-xs text-mv-dim">
              Posted by{" "}
              <span className="text-mv-accent font-semibold">
                u/{post.authorName ?? "deleted"}
              </span>
            </span>
            <Dot />
            <span className="text-xs text-mv-dim">
              <TimeAgo date={post.created_at} />
            </span>
            {post.edited_at && (
              <>
                <Dot />
                <span className="text-xs text-mv-dim">
                  edited <TimeAgo date={post.edited_at} />
                </span>
              </>
            )}
            {post.type !== "text" && (
              <span className="text-xs font-semibold text-mv-primary bg-mv-primary/10 border border-mv-primary/20 rounded px-2 py-0.5 uppercase tracking-wider">
                {post.type}
              </span>
            )}
          </div>

          {/* Title + flair */}
          <div className="flex items-start gap-3 mb-4 flex-wrap">
            <h1 className="text-xl font-bold text-mv-text leading-snug tracking-tight">
              {post.title}
            </h1>
            {post.flair && (
              <div className="mt-1 min-w-0">
                <FlairBadge name={post.flair.name} color={post.flair.color} />
              </div>
            )}
          </div>

          {isEditing ? (
            <EditPostForm post={post} onClose={() => setIsEditing(false)} />
          ) : (
            <PostBody post={post} />
          )}
        </div>

        {hasPersonMenu && (
          <PersonMenuButton
            person={{ id: post.author_id, name: post.authorName }}
            isBlocked={post.author_is_blocked}
            className="absolute right-2.5 top-2.5 md:right-4 md:top-4"
          />
        )}
      </div>

      {/* Footer */}
      <div className="px-4 md:px-6 py-3 border-t border-mv-border flex flex-wrap items-center gap-x-4 gap-y-3">
        <span className="flex items-center gap-1.5 text-xs text-mv-dim">
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path
              d="M1 1h11v8H7.5L5 12V9H1V1z"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeLinejoin="round"
            />
          </svg>
          {commentCount} {commentCount === 1 ? "comment" : "comments"}
        </span>
        {/* The form has a Save button too. */}
        {!isEditing && <PostBookmark post={post} />}
        {!post.is_removed && <ShareButton post={post} />}
        {canEdit && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            disabled={isEditing}
            className={OWNER_BUTTON}
          >
            Edit
          </button>
        )}
        {isOwn && <DeletePostButton postId={post.id} className={OWNER_BUTTON} />}
        {!isOwn && !post.is_removed && <ReportButton type="post" id={post.id} />}
      </div>
    </div>
  );
}
