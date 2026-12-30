import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import CommentSection from "@/components/CommentSection";
import BanNotice from "@/components/bans/BanNotice";
import BlockedNotice from "@/components/blocks/BlockedNotice";
import MissingCommentNotice from "@/components/comments/MissingCommentNotice";
import DeletedPost from "@/components/posts/DeletedPost";
import PostDetail from "@/components/posts/PostDetail";
import { getAdminAccess } from "@/lib/adminAuth";
import { requireUser } from "@/lib/auth";
import { parseLinkedComment } from "@/lib/commentLink";
import { countComments, getComments } from "@/lib/comments";
import { getCommunityBan } from "@/lib/communityBans";
import { isModerator } from "@/lib/moderators";
import { getBlockedPost, getPost } from "@/lib/posts";

export default async function PostPage({ params, searchParams }) {
  const { id } = await params;
  const linkedCommentId = parseLinkedComment(await searchParams);
  const supabase = await createClient();

  const user = await requireUser();

  const post =
    (await getPost(supabase, id, user.id)) ??
    (await getBlockedPost(supabase, id, user.id));
  if (!post) redirect("/feed");

  const { community } = post;
  const isDeleted     = post.deleted_at !== null
  // Without its content, because the user has blocked the author.
  const isHidden      = post.isHidden === true
  // A banned person can still read the post.
  const [isMod, { isAdmin }, ban] = await Promise.all([
    isModerator(supabase, community.id),
    getAdminAccess(),
    getCommunityBan(supabase, community.id, user.id),
  ]);
  const canRemove     = isMod || isAdmin
  const isBanned      = ban !== null

  if (post.is_removed && !canRemove) redirect(`/c/${community.name}`);

  const comments = await getComments(supabase, post.id, user.id);
  const isLinkBroken =
    linkedCommentId !== null && !comments.some(({ id }) => id === linkedCommentId);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-sans">

      {/* Back link */}
      <Link
        href={`/c/${community.name}`}
        className="inline-flex items-center gap-2 text-mv-muted text-sm font-medium mb-6 hover:text-mv-text transition-colors"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path d="M10 3L5 8l5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        c/{community.name}
      </Link>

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
          canBan={isMod}
          readOnly={isBanned || isDeleted || isHidden}
          linkedCommentId={linkedCommentId}
        />
      )}
    </div>
  );
}
