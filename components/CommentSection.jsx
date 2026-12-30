"use client";

import { useRef, useState, useTransition } from "react";
import { createClient } from "@/utils/supabase/client";
import TimeAgo from "@/components/TimeAgo";
import VoteButtons from "@/components/VoteButtons";
import ModMenu from "@/components/ModMenu";
import PersonMenuButton from "@/components/blocks/PersonMenuButton";
import DeleteCommentButton from "@/components/comments/DeleteCommentButton";
import EditCommentForm from "@/components/comments/EditCommentForm";
import ReportButton from "@/components/reports/ReportButton";
import { getCommentAnchor, getIdsAbove } from "@/lib/commentLink";
import { addComment, countComments, isHiddenByBlock } from "@/lib/comments";
import { useUnsavedText } from "@/lib/useUnsavedText";

const MAX_DEPTH = 6;

const OWNER_BUTTON =
  "text-xs font-medium text-mv-dim hover:text-mv-accent transition-colors disabled:pointer-events-none disabled:opacity-40";

// The border of the comment that the user came for.
const LINKED = "border-mv-primary ring-1 ring-mv-primary/50";

function Divider() {
  return <span className="text-mv-border text-xs select-none">|</span>;
}

// The text that takes the place of a comment, or null when it can be shown.
function getPlaceholder({ comment, isRemoved, isMod, isBlockedOpen }) {
  if (comment.deleted_at) return "[deleted]";
  if (comment.author_is_blocked && (!isBlockedOpen || isHiddenByBlock(comment))) {
    return "[comment by someone you blocked]";
  }
  return isRemoved && !isMod ? "[comment removed by moderator]" : null;
}

function Replies({ replies, thread, depth }) {
  return (
    <div>
      {replies.map((reply) => (
        <Comment key={reply.id} comment={reply} thread={thread} depth={depth} />
      ))}
    </div>
  );
}

// ─── Single comment node (recursive) ─────────────────────────────────────────
// `thread` is what every comment of the post shares. CommentSection makes it.
function Comment({ comment, thread, depth = 0 }) {
  const {
    userId,
    postId,
    communityId,
    communityName,
    isMod,
    unbannableIds,
    readOnly,
    linkedCommentId,
  } = thread;

  const [collapsed, setCollapsed] = useState(false);
  const [openedFor, setOpenedFor] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [replying, setReplying] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [replyError, setReplyError] = useState("");
  const [isPending, startTransition] = useTransition();
  const [isRemoved, setIsRemoved] = useState(comment.is_removed ?? false);
  const wrapperRef = useRef(null);

  const supabase = createClient();

  useUnsavedText(replying && replyText.trim() !== "");

  const replies = thread.comments.filter((c) => c.parent_comment_id === comment.id);
  const hasReplies = replies.length > 0;
  // Replies move to the right, less so on small screens. The deepest ones stay in line
  // with each other, or there would be no room left for their text.
  const isIndented = depth > 0 && depth <= MAX_DEPTH;
  // The margin for scrolling keeps the comment below the top bar when a link leads to it.
  const wrapperClass = `mt-2.5 scroll-mt-18 ${isIndented ? "md:ml-5" : ""}`;
  const anchor = getCommentAnchor(comment.id);
  const isLinked = comment.id === linkedCommentId;
  // Moderators often come for a comment because it was reported.
  const [isBlockedOpen, setIsBlockedOpen] = useState(
    isLinked && comment.author_is_blocked,
  );
  const isOwn = comment.author_id === userId;
  const authorName = comment.profiles?.username;
  const placeholder = getPlaceholder({ comment, isRemoved, isMod, isBlockedOpen });

  // A link to one of the replies opens the thread again. After that, the user can still
  // close it.
  if (openedFor !== linkedCommentId && thread.idsAboveLinked.has(comment.id)) {
    setOpenedFor(linkedCommentId);
    setCollapsed(false);
  }

  async function handleReply(e) {
    e.preventDefault();
    if (!replyText.trim()) return;
    setReplyError("");

    startTransition(async () => {
      const { comment: reply, error } = await addComment(supabase, {
        body: replyText.trim(),
        postId,
        authorId: userId,
        parentId: comment.id,
      });

      if (error) {
        setReplyError(error);
        return;
      }

      thread.onAdded(reply);
      setReplyText("");
      setReplying(false);
      setCollapsed(false);
    });
  }

  // Mod: remove callback updates local state immediately
  function handleCommentRemoved(id, removed) {
    // Only this comment's own removal is handled here; nested ones handle themselves
    if (id === comment.id) setIsRemoved(removed);
  }

  function showBlocked() {
    setIsBlockedOpen(true);
    // The button that has the focus goes away.
    wrapperRef.current.focus();
  }

  // ── Placeholder for a deleted, removed (non-mod view) or blocked comment ────
  if (placeholder) {
    return (
      <div
        id={anchor}
        ref={wrapperRef}
        tabIndex={-1}
        className={`${wrapperClass} outline-none`}
      >
        <div className="flex gap-0 min-w-0">
          {isIndented && (
            <div className="w-4 shrink-0 flex justify-center md:mr-2 self-stretch">
              <div className="w-px bg-mv-border h-full" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div
              className={`bg-mv-surface-2 border rounded-xl px-4 py-3 ${isLinked ? LINKED : "border-mv-border"}`}
            >
              <p className="text-xs text-mv-dim italic">{placeholder}</p>
              {/* Only moderators and admins get the text. */}
              {comment.author_is_blocked && !isHiddenByBlock(comment) && (
                <button
                  type="button"
                  onClick={showBlocked}
                  className="mt-1.5 text-xs font-medium text-mv-accent hover:text-mv-text transition-colors"
                >
                  Show comment
                </button>
              )}
            </div>
            {/* Still render replies so thread structure is preserved */}
            {!collapsed && hasReplies && (
              <Replies replies={replies} thread={thread} depth={depth + 1} />
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Full comment ───────────────────────────────────────────────────────────
  return (
    <div
      id={anchor}
      ref={wrapperRef}
      tabIndex={-1}
      className={`${wrapperClass} outline-none`}
    >
      <div className="flex gap-0 min-w-0">
        {/* Thread line */}
        {isIndented && (
          <button
            onClick={() => setCollapsed((p) => !p)}
            aria-label={collapsed ? "Expand thread" : "Collapse thread"}
            className="w-4 shrink-0 flex justify-center group cursor-pointer self-stretch py-0 border-none bg-transparent md:mr-2"
          >
            <div
              className={`w-px transition-colors duration-150 h-full
              ${collapsed ? "bg-mv-primary/60" : "bg-mv-border group-hover:bg-mv-primary/70"}`}
            />
          </button>
        )}

        <div className="flex-1 min-w-0">
          {/* Removed banner — mods see content but with a warning */}
          {isRemoved && isMod && (
            <div className="flex items-center gap-1.5 mb-1 px-3 py-1 rounded-lg border border-red-500/20 bg-red-500/5 w-fit">
              <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
                <circle
                  cx="7"
                  cy="7"
                  r="5.5"
                  stroke="#f87171"
                  strokeWidth="1.2"
                />
                <path
                  d="M4.5 7h5"
                  stroke="#f87171"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                />
              </svg>
              <span className="text-xs font-semibold text-red-400">
                Removed — visible to mods only
              </span>
            </div>
          )}

          {/* Comment bubble */}
          <div
            className={`border rounded-xl px-4 py-3 transition-colors
            ${
              isRemoved && isMod
                ? "bg-mv-surface border-red-500/20 opacity-70"
                : `bg-mv-surface ${isLinked ? LINKED : "border-mv-border"}`
            }`}
          >
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="text-xs font-semibold text-mv-accent">
                u/{comment.profiles?.username ?? "deleted"}
              </span>
              <span className="text-mv-dim text-xs">·</span>
              <span className="text-xs text-mv-dim">
                <TimeAgo date={comment.created_at} />
              </span>
              {comment.edited_at && (
                <>
                  <span className="text-mv-dim text-xs">·</span>
                  <span className="text-xs text-mv-dim">
                    edited <TimeAgo date={comment.edited_at} />
                  </span>
                </>
              )}
              {depth >= MAX_DEPTH && (
                <span className="text-xs text-mv-dim bg-mv-surface-2 border border-mv-border rounded px-1.5 py-0.5">
                  deep thread
                </span>
              )}
            </div>
            {isEditing ? (
              <EditCommentForm
                comment={comment}
                onClose={() => setIsEditing(false)}
              />
            ) : (
              <p className="text-sm text-mv-muted leading-relaxed">
                {comment.body}
              </p>
            )}
          </div>

          {/* Action bar */}
          <div className="flex items-center gap-2 md:gap-3 mt-1.5 px-1 flex-wrap">
            <VoteButtons
              type="comment"
              item={comment}
              name={`comment by u/${authorName ?? "deleted"}`}
              layout="horizontal"
              readOnly={readOnly}
            />

            {!readOnly && (
              <>
                <Divider />

                <button
                  onClick={() => setReplying((p) => !p)}
                  className={`flex items-center gap-1 text-xs font-medium transition-colors
                    ${replying ? "text-mv-accent" : "text-mv-dim hover:text-mv-accent"}`}
                >
                  <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M1 1h10v7H6.5L4 11V8H1V1z"
                      stroke="currentColor"
                      strokeWidth="1.1"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Reply
                </button>
              </>
            )}

            {isOwn && !isRemoved && !readOnly && (
              <>
                <Divider />
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  disabled={isEditing}
                  className={OWNER_BUTTON}
                >
                  Edit
                </button>
              </>
            )}

            {isOwn && (
              <>
                <Divider />
                <DeleteCommentButton
                  commentId={comment.id}
                  postId={postId}
                  onDeleted={thread.onDeleted}
                  className={OWNER_BUTTON}
                />
              </>
            )}

            {!isRemoved && !isOwn && (
              <>
                <Divider />
                <ReportButton type="comment" id={comment.id} />
              </>
            )}

            {!isOwn && authorName && (
              <>
                <Divider />
                <PersonMenuButton
                  person={{ id: comment.author_id, name: authorName }}
                  isBlocked={comment.author_is_blocked}
                  fallbackFocusRef={wrapperRef}
                />
              </>
            )}

            {hasReplies && (
              <>
                <Divider />
                <button
                  onClick={() => setCollapsed((p) => !p)}
                  className="flex items-center gap-1 text-xs font-medium text-mv-dim hover:text-mv-accent transition-colors ml-auto"
                >
                  {collapsed ? (
                    <>
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        fill="none"
                      >
                        <path
                          d="M3 2l4 3-4 3"
                          stroke="currentColor"
                          strokeWidth="1.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      {replies.length}{" "}
                      {replies.length === 1 ? "reply" : "replies"}
                    </>
                  ) : (
                    <>
                      <svg
                        width="10"
                        height="10"
                        viewBox="0 0 10 10"
                        fill="none"
                      >
                        <path
                          d="M2 3l3 4 3-4"
                          stroke="currentColor"
                          strokeWidth="1.3"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Collapse
                    </>
                  )}
                </button>
              </>
            )}

            {/* Mod menu */}
            {isMod && (
              <>
                <Divider />
                <ModMenu
                  type="comment"
                  targetId={comment.id}
                  targetAuthorId={comment.author_id}
                  targetAuthorName={comment.profiles?.username}
                  communityId={communityId}
                  communityName={communityName}
                  isRemoved={isRemoved}
                  canBan={unbannableIds?.includes(comment.author_id) === false}
                  onRemoved={handleCommentRemoved}
                />
              </>
            )}
          </div>

          {/* Reply form */}
          {replying && (
            <form onSubmit={handleReply} className="mt-2 flex flex-col gap-2">
              <textarea
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to u/${comment.profiles?.username ?? "deleted"}...`}
                rows={2}
                autoFocus
                className="w-full bg-mv-surface-2 border border-mv-border rounded-xl px-4 py-2.5 text-sm text-mv-text placeholder-mv-dim outline-none font-sans focus:border-mv-primary transition-colors resize-none leading-relaxed"
              />
              {replyError && <p className="text-xs text-red-400">{replyError}</p>}
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isPending || !replyText.trim()}
                  className="h-8 px-4 bg-mv-primary text-mv-text text-xs font-semibold rounded-lg disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
                >
                  {isPending ? "Posting…" : "Reply"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReplying(false);
                    setReplyText("");
                  }}
                  className="h-8 px-4 text-xs font-medium text-mv-dim hover:text-mv-muted transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Nested replies */}
          {!collapsed && hasReplies && (
            <Replies replies={replies} thread={thread} depth={depth + 1} />
          )}

          {/* Collapsed pill */}
          {collapsed && hasReplies && (
            <button
              onClick={() => setCollapsed(false)}
              className="mt-2 flex items-center gap-2 text-xs text-mv-dim hover:text-mv-accent transition-colors border border-mv-border hover:border-mv-primary/40 rounded-lg px-3 py-1.5 bg-mv-surface-2 hover:bg-mv-surface"
            >
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                <path
                  d="M3 2l4 3-4 3"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="font-medium">
                {replies.length}{" "}
                {replies.length === 1 ? "reply" : "replies"} hidden
              </span>
              <span className="text-mv-border">· click to expand</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main CommentSection ──────────────────────────────────────────────────────
// `isMod` is for people who may remove comments. `unbannableIds` is for the moderators of the
// community, who can ban everyone except these people. For others it is null. `readOnly`
// hides everything that writes, for people banned from the community and for deleted posts.
// They can still delete their own comments. `linkedCommentId` is the comment that the
// address leads to, or null.
export default function CommentSection({
  postId,
  userId,
  initialComments,
  communityId,
  communityName,
  isMod = false,
  unbannableIds = null,
  readOnly = false,
  linkedCommentId = null,
}) {
  // The comments posted since the page was loaded. When it is loaded again, after an
  // edit or deletion, they are in `initialComments` too.
  const [added, setAdded] = useState([]);
  const [body, setBody] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const supabase = createClient();

  useUnsavedText(body.trim() !== "");

  const loadedIds = new Set(initialComments.map((c) => c.id));
  const comments = [...initialComments, ...added.filter((c) => !loadedIds.has(c.id))];
  const topLevelComments = comments.filter((c) => c.parent_comment_id === null);
  const totalCount = countComments(comments);

  function handleAdded(comment) {
    setAdded((prev) => [...prev, comment]);
  }

  // One that still has replies comes back as "[deleted]" when the page is loaded again.
  function handleDeleted(commentId) {
    setAdded((prev) => prev.filter((c) => c.id !== commentId));
  }

  const thread = {
    comments,
    userId,
    postId,
    communityId,
    communityName,
    isMod,
    unbannableIds,
    readOnly,
    linkedCommentId,
    idsAboveLinked: getIdsAbove(comments, linkedCommentId),
    onAdded: handleAdded,
    onDeleted: handleDeleted,
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (!body.trim()) return;
    setError("");

    startTransition(async () => {
      const { comment, error } = await addComment(supabase, {
        body: body.trim(),
        postId,
        authorId: userId,
      });

      if (error) {
        setError(error);
        return;
      }

      handleAdded(comment);
      setBody("");
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-sm font-bold text-mv-text">
        {totalCount} {totalCount === 1 ? "Comment" : "Comments"}
      </h2>

      {/* Add comment form */}
      {!readOnly && (
        <form
          onSubmit={handleSubmit}
          className="bg-mv-surface border border-mv-border rounded-2xl p-4 flex flex-col gap-3"
        >
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="What are your thoughts?"
            rows={3}
            className="w-full bg-mv-surface-2 border border-mv-border rounded-xl px-4 py-3 text-sm text-mv-text placeholder-mv-dim outline-none font-sans focus:border-mv-primary transition-colors resize-none leading-relaxed"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending || !body.trim()}
              className="h-9 px-5 flex items-center gap-2 bg-mv-primary text-mv-text text-sm font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-opacity"
            >
              {isPending ? (
                <>
                  <span className="w-3 h-3 border-2 border-mv-text/30 border-t-mv-text rounded-full animate-spin" />
                  Posting…
                </>
              ) : (
                "Comment"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Comments list */}
      {topLevelComments.length > 0 ? (
        <div className="flex flex-col">
          {topLevelComments.map((comment) => (
            <Comment key={comment.id} comment={comment} thread={thread} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2 py-12 bg-mv-surface border border-mv-border rounded-2xl text-center">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <path
              d="M3 3h26v19H18L13 28v-6H3V3z"
              stroke="var(--mv-border)"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M10 12h12M10 17h8"
              stroke="var(--mv-dim)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
          <p className="text-sm font-semibold text-mv-text mt-1">
            No comments yet
          </p>
          <p className="text-xs text-mv-muted font-normal">
            Be the first to share your thoughts
          </p>
        </div>
      )}
    </div>
  );
}
