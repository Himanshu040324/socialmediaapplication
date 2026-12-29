"use client";

import Link from "next/link";
import ErrorToast from "@/components/ErrorToast";
import FlairManager from "@/components/FlairManager";
import BanNotice from "@/components/bans/BanNotice";
import BannedUsersManager from "@/components/bans/BannedUsersManager";
import CreatorNotMemberNotice from "@/components/communities/CreatorNotMemberNotice";
import MembershipButton from "@/components/communities/MembershipButton";
import CommunityPostCard from "@/components/posts/CommunityPostCard";
import FlairFilter from "@/components/posts/FlairFilter";
import PostList from "@/components/posts/PostList";
import SortTabs from "@/components/posts/SortTabs";
import ReportsPanel from "@/components/reports/ReportsPanel";
import { useFeedView } from "@/lib/useFeedView";
import { useMembership } from "@/lib/useMembership";
import { usePostFeed } from "@/lib/usePostFeed";

function joinedDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

// Pinned posts first and removed ones last. They arrive in this order, and this
// keeps it right after the creator pins or removes one.
function arrangePosts(posts) {
  const getPlace = (post) => (post.is_removed ? 2 : post.is_pinned ? 0 : 1);
  return [...posts].sort((a, b) => getPlace(a) - getPlace(b));
}

function EmptyPosts({ hasFilter, onClearFilter, submitHref }) {
  return (
    <div className="bg-mv-surface border border-mv-border rounded-2xl py-16 text-center">
      <div className="w-12 h-12 rounded-2xl bg-mv-surface-2 border border-mv-border flex items-center justify-center mx-auto mb-3">
        <svg width="20" height="20" viewBox="0 0 13 13" fill="none">
          <path
            d="M1 1h11v8H7.5L5 12V9H1V1z"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinejoin="round"
            className="text-mv-dim"
          />
        </svg>
      </div>
      <p className="text-sm text-mv-muted font-medium">
        {hasFilter ? "No posts with this flair" : "No posts yet"}
      </p>
      {hasFilter ? (
        <button
          type="button"
          onClick={onClearFilter}
          className="inline-block mt-3 text-xs text-mv-accent border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors"
        >
          Clear filter
        </button>
      ) : (
        submitHref && (
          <Link
            href={submitHref}
            className="inline-block mt-3 text-xs text-mv-accent border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors"
          >
            Be the first to post
          </Link>
        )
      )}
    </div>
  );
}

// ─── Main CommunityPage ───────────────────────────────────────────────────────
// `membership` is for useMembership. `query` and `firstPage` are for usePostFeed.
// `postCount` is null when the posts couldn't be counted. `ban` is the user's own
// ban, or null. `bans` and `reports` are only for the creator: all bans and the open
// reports.
export default function CommunityPage({
  community,
  membership,
  isCreator,
  view,
  query,
  firstPage,
  postCount,
  flairs = [],
  ban = null,
  bans = [],
  reports = null,
}) {
  const {
    isMember,
    memberCount,
    isPending: isSaving,
    toggleMembership,
    error: membershipError,
    clearError: clearMembershipError,
  } = useMembership(community.id, membership);
  const feed = usePostFeed({ query, firstPage });
  const { view: shownView, isPending, changeView } = useFeedView(view);

  const isMod = isCreator;
  const isBanned = ban !== null;

  const membershipButton = (
    <MembershipButton
      isMember={isMember}
      isSaving={isSaving}
      onToggle={toggleMembership}
    />
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-sans">
      {isBanned && (
        <BanNotice communityName={community.name} reason={ban.reason} />
      )}
      {isCreator && !isMember && (
        <CreatorNotMemberNotice>{membershipButton}</CreatorNotMemberNotice>
      )}

      {/* ── Community header ── */}
      <div className="bg-mv-surface border border-mv-border rounded-2xl overflow-hidden mb-6">
        {/* Banner */}
        <div className="relative h-32 w-full">
          {community.banner_url ? (
            <img
              src={community.banner_url}
              alt={`${community.name} banner`}
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background:
                  "linear-gradient(135deg, var(--mv-surface-2) 0%, var(--mv-border) 100%)",
              }}
            />
          )}
        </div>

        <div className="px-5 pb-5">
          <div className="flex flex-wrap items-start justify-between gap-x-3 mb-3">
            {/* Avatar overlaps banner */}
            <div className="relative -mt-7 w-14 h-14 rounded-2xl border-4 border-mv-surface overflow-hidden bg-mv-surface shrink-0">
              {community.avatar_url ? (
                <img
                  src={community.avatar_url}
                  alt={community.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="w-full h-full flex items-center justify-center text-xl font-bold text-mv-primary bg-mv-primary/10">
                  {community.name?.[0]?.toUpperCase()}
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-3">
              {isMod && (
                <span
                  className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1.5 rounded-xl border"
                  style={{
                    color: "var(--mv-primary)",
                    borderColor: "var(--mv-primary)",
                    background: "rgba(124,111,224,0.08)",
                  }}
                >
                  <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
                    <path
                      d="M7 1.5L2 4v3.5C2 10.54 4.24 13 7 13s5-2.46 5-5.5V4L7 1.5z"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Moderator
                </span>
              )}
              {(isMember || isCreator) && (
                <Link
                  href={`/c/${community.name}/submit`}
                  className="flex items-center gap-1.5 text-xs font-semibold text-mv-accent border border-mv-border hover:border-mv-primary px-3 py-2 rounded-xl transition-colors"
                >
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                    <path
                      d="M7 2v10M2 7h10"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  Create Post
                </Link>
              )}
              {!isCreator && !isBanned && membershipButton}
            </div>
          </div>

          <h1 className="text-lg font-bold text-mv-text tracking-tight leading-none mb-1">
            c/{community.name}
          </h1>
          {community.description && (
            <p className="text-sm text-mv-muted leading-relaxed mb-4 max-w-lg">
              {community.description}
            </p>
          )}

          {/* Stats */}
          <div className="flex items-center gap-5 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-mv-dim">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <circle
                  cx="5.5"
                  cy="4.5"
                  r="2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M1 12c0-2.21 2.01-4 4.5-4s4.5 1.79 4.5 4"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <circle
                  cx="10.5"
                  cy="4.5"
                  r="1.5"
                  stroke="currentColor"
                  strokeWidth="1.1"
                />
                <path
                  d="M12.5 12c0-1.66-1.34-3-3-3"
                  stroke="currentColor"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                <span className="font-semibold text-mv-muted">
                  {memberCount.toLocaleString()}
                </span>{" "}
                {memberCount === 1 ? "member" : "members"}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-mv-dim">
              <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
                <rect
                  x="2"
                  y="3"
                  width="10"
                  height="9"
                  rx="1.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M5 2v2M9 2v2M2 7h10"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
              <span>
                Created{" "}
                <span className="font-semibold text-mv-muted">
                  {joinedDate(community.created_at)}
                </span>
              </span>
            </div>
            {community.profiles?.username && (
              <div className="flex items-center gap-1.5 text-xs text-mv-dim">
                <svg width="13" height="13" viewBox="0 0 14 14" fill="none" className="shrink-0">
                  <path
                    d="M7 1.5L2 4v3.5C2 10.54 4.24 13 7 13s5-2.46 5-5.5V4L7 1.5z"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>
                  Moderated by{" "}
                  <Link
                    href={`/u/${community.profiles.username}`}
                    className="font-semibold text-mv-accent hover:text-mv-text transition-colors"
                  >
                    u/{community.profiles.username}
                  </Link>
                </span>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs text-mv-dim">
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
                <path
                  d="M1 1h11v8H7.5L5 12V9H1V1z"
                  stroke="currentColor"
                  strokeWidth="1.1"
                  strokeLinejoin="round"
                />
              </svg>
              <span>
                <span className="font-semibold text-mv-muted">
                  {postCount ?? "–"}
                </span>{" "}
                posts
              </span>
            </div>
          </div>

          {/* Moderator tools */}
          {isMod && (
            <>
              <FlairManager
                communityId={community.id}
                initialFlairs={flairs}
              />
              <BannedUsersManager communityId={community.id} bans={bans} />
              <ReportsPanel
                reports={reports}
                onRemoved={(id, removed) =>
                  feed.updatePost(id, { is_removed: removed })
                }
              />
            </>
          )}
        </div>
      </div>

      <SortTabs sort={shownView.sort} onChange={(sort) => changeView({ sort })} />

      {flairs.length > 0 && (
        <FlairFilter
          flairs={flairs}
          activeFlair={shownView.flair}
          onChange={(flair) => changeView({ flair })}
        />
      )}

      <PostList
        feed={{ ...feed, posts: arrangePosts(feed.posts) }}
        isPending={isPending}
        renderPost={(post) => (
          <CommunityPostCard
            key={post.id}
            post={post}
            community={community}
            isMod={isMod}
            readOnly={isBanned}
            onPostChanged={feed.updatePost}
          />
        )}
        emptyState={
          <EmptyPosts
            hasFilter={view.flair !== null}
            onClearFilter={() => changeView({ flair: null })}
            submitHref={
              isMember || isCreator ? `/c/${community.name}/submit` : null
            }
          />
        }
      />

      <ErrorToast message={membershipError} onDismiss={clearMembershipError} />
    </div>
  );
}
