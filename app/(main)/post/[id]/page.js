import { createClient } from "@/utils/supabase/server";
import CommentSection from "@/components/CommentSection";
import BanNotice from "@/components/bans/BanNotice";
import BlockedNotice from "@/components/blocks/BlockedNotice";
import MissingCommentNotice from "@/components/comments/MissingCommentNotice";
import ContentLink from "@/components/navigation/ContentLink";
import DeletedPost from "@/components/posts/DeletedPost";
import PostDetail from "@/components/posts/PostDetail";
import { requireUser } from "@/lib/auth";
import { parseLinkedComment } from "@/lib/commentLink";
import { countComments, getComments } from "@/lib/comments";
import { loadUnbannableIds } from "@/lib/moderators";
import { openPost } from "@/lib/openPages";
import { getUserTitle } from "@/lib/pageTitle";

// Only what the page shows too.
function getPostTitle(post) {
  if (post.deleted_at) return "Deleted post";
  if (post.isHidden) return "Post by someone you blocked";
  return getUserTitle(post.title);
}

export async function generateMetadata({ params }) {
  const { post } = await openPost((await params).id);
  return { title: getPostTitle(post) };
}

export default async function PostPage({ params, searchParams }) {
  const { id } = await params;
  const linkedCommentId = parseLinkedComment(await searchParams);
  const supabase = await createClient();

  const user = await requireUser();

  const { post, isMod, canRemove, ban } = await openPost(id);
  const { community } = post;
  const isDeleted     = post.deleted_at !== null
  // Without its content, because the user has blocked the author.
  const isHidden      = post.isHidden === true
  const isBanned      = ban !== null

  const [comments, unbannableIds] = await Promise.all([
    getComments(supabase, post.id, user.id),
    isMod
      ? loadUnbannableIds(supabase, { communityId: community.id, viewerId: user.id })
      : null,
  ]);
  const isLinkBroken =
    linkedCommentId !== null && !comments.some(({ id }) => id === linkedCommentId);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-sans">

      {/* Back link */}
      <ContentLink
        href={`/c/${community.name}`}
        className="inline-flex items-center gap-2 text-mv-muted text-sm font-medium mb-6 hover:text-mv-text transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        c/{community.name}
      </ContentLink>

      {isLinkBroken && <MissingCommentNotice commentId={linkedCommentId} />}

      {isBanned && <BanNotice communityName={community.name} reason={ban.reason} />}

      {/* Removed notice (moderators and admins only) */}
      {post.is_removed && (
        <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/20 bg-red-500/5">
          <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
            <circle cx="7" cy="7" r="5.5" stroke="#f87171" strokeWidth="1.2"/>
            <path d="M4.5 7h5" stroke="#f87171" strokeWidth="1.3" strokeLinecap="round"/>
          </svg>
          <span className="text-xs font-semibold text-red-400">This post has been removed — only visible to moderators</span>
        </div>
      )}

      {post.author_is_blocked && (
        <BlockedNotice person={{ id: post.author_id, name: post.authorName }}>
          {isHidden
            ? "Unblock them to see this post."
            : "You still see this post, so that you can moderate it."}
        </BlockedNotice>
      )}

      {isDeleted && <DeletedPost post={post} />}

      {!isDeleted && !isHidden && (
        <PostDetail
          post={post}
          viewerId={user.id}
          commentCount={countComments(comments)}
          readOnly={isBanned}
        />
      )}

      {((!isDeleted && !isHidden) || comments.length > 0) && (
        <CommentSection
          postId={post.id}
          userId={user.id}
          initialComments={comments}
          communityId={community.id}
          communityName={community.name}
          isMod={canRemove}
          unbannableIds={unbannableIds}
          readOnly={isBanned || isDeleted || isHidden}
          linkedCommentId={linkedCommentId}
        />
      )}
    </div>
  );
}
