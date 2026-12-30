"use client";

import { useState } from "react";
import Link from "next/link";
import { Settings } from "lucide-react";
import EditProfileModal from "@/components/EditProfileModal";
import BlockButton from "@/components/blocks/BlockButton";
import BlockedNotice from "@/components/blocks/BlockedNotice";
import PostCard from "@/components/posts/PostCard";
import PostList from "@/components/posts/PostList";
import { usePostFeed } from "@/lib/usePostFeed";
import { cn } from "@/lib/utils";

// For the buttons on the banner.
const BANNER_BUTTON =
  "flex items-center gap-1.5 text-xs font-semibold bg-black/40 hover:bg-black/60 text-white border border-white/20 px-3 py-1.5 rounded-xl backdrop-blur-sm transition-colors";

function joinedDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
}

function EmptyPosts({ isOwner, isBlocked }) {
  return (
    <div className="bg-mv-surface border border-mv-border rounded-2xl py-14 text-center">
      <p className="text-sm text-mv-muted font-medium">
        {isBlocked ? "No posts to show" : "No posts yet"}
      </p>
      {isOwner && (
        <p className="text-xs text-mv-dim mt-1">
          Head to a community and share something!
        </p>
      )}
    </div>
  );
}

// ─── Main ProfilePage ─────────────────────────────────────────────────────────
// `query` and `firstPage` are for usePostFeed. `postCount` is null when the posts
// couldn't be counted. `isBlocked` says whether the user has blocked this person.
export default function ProfilePage({
  profile: initialProfile,
  karma,
  query,
  firstPage,
  postCount,
  isOwner,
  isBlocked = false,
}) {
  const [profile, setProfile] = useState(initialProfile);
  const [editOpen, setEditOpen] = useState(false);
  // The list starts again when the user blocks or unblocks this person.
  const feed = usePostFeed({ query: { ...query, isBlocked }, firstPage });
  const person = { id: profile.id, name: profile.username };

  const DEFAULT_BANNER =
    "linear-gradient(135deg, var(--mv-surface-2) 0%, var(--mv-border) 100%)";

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 font-sans">
      {/* ── Profile header card ── */}
      <div className="bg-mv-surface border border-mv-border rounded-2xl overflow-hidden mb-6">
        {/* Banner */}
        <div className="relative h-36 w-full">
          {profile.banner_url ? (
            <img
              src={profile.banner_url}
              alt="Profile banner"
              className="w-full h-full object-cover"
            />
          ) : (
            <div
              className="w-full h-full"
              style={{ background: DEFAULT_BANNER }}
            />
          )}

          {/* Buttons — top right of banner */}
          {!isOwner && !isBlocked && (
            <BlockButton
              person={person}
              className={cn(BANNER_BUTTON, "absolute top-3 right-3")}
            />
          )}
          {isOwner && (
            <div className="absolute top-3 right-3 flex gap-2">
              <button onClick={() => setEditOpen(true)} className={BANNER_BUTTON}>
                <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
                  <path
                    d="M9.5 2.5l2 2L4 12H2v-2L9.5 2.5z"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinejoin="round"
                  />
                </svg>
                Edit profile
              </button>
              <Link href="/settings" className={BANNER_BUTTON}>
                <Settings size={11} aria-hidden="true" />
                Settings
              </Link>
            </div>
          )}
        </div>

        {/* Avatar + info row */}
        <div className="px-5 pb-5">
          {/* Avatar overlaps banner */}
          <div className="relative flex items-end justify-between -mt-8 mb-3">
            <div className="w-16 h-16 rounded-full border-4 border-mv-surface overflow-hidden bg-mv-surface-2 shrink-0">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.username}
                  className="w-full h-full object-cover"
                />
              ) : (
                /* Default avatar — first letter of username */
                <div className="w-full h-full flex items-center justify-center text-xl font-bold text-mv-primary bg-mv-primary/10">
                  {profile.username?.[0]?.toUpperCase()}
                </div>
              )}
            </div>
          </div>

          {/* Username */}
          <h1 className="text-lg font-bold text-mv-text tracking-tight leading-none mb-1">
            u/{profile.username}
          </h1>

          {/* Bio */}
          {profile.bio ? (
            <p className="text-sm text-mv-muted leading-relaxed mb-3 max-w-lg">
              {profile.bio}
            </p>
          ) : isOwner ? (
            <p className="text-sm text-mv-dim italic mb-3">
              No bio yet.{" "}
              <button
                onClick={() => setEditOpen(true)}
                className="text-mv-accent hover:underline"
              >
                Add one
              </button>
            </p>
          ) : (
            <p className="text-sm text-mv-dim italic mb-3">No bio.</p>
          )}

          {/* Stats row */}
          <div className="flex items-center gap-4 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-mv-dim">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
                <path
                  d="M7 2L13 9H1L7 2Z"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                  fill="currentColor"
                  className="text-mv-primary"
                />
              </svg>
              <span>
                <span className="font-semibold text-mv-muted">{karma}</span>{" "}
                karma
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-mv-dim">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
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
                Joined{" "}
                <span className="font-semibold text-mv-muted">
                  {joinedDate(profile.created_at)}
                </span>
              </span>
            </div>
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
                <span className="font-semibold text-mv-muted">
                  {postCount ?? "–"}
                </span>{" "}
                posts
              </span>
            </div>
          </div>
        </div>
      </div>

      {isBlocked && (
        <BlockedNotice person={person}>
          You don&apos;t see their posts and comments. If you moderate a community, you
          still see the ones there.
        </BlockedNotice>
      )}

      {/* ── Posts section ── */}
      <div className="mb-4">
        <h2 className="text-sm font-bold text-mv-text mb-3">
          Posts
          <span className="ml-2 text-xs font-normal text-mv-dim">
            {postCount ?? "–"}
          </span>
        </h2>

        <PostList
          feed={feed}
          renderPost={(post) => (
            <PostCard key={post.id} post={post} showAuthor={false} />
          )}
          emptyState={<EmptyPosts isOwner={isOwner} isBlocked={isBlocked} />}
        />
      </div>

      {/* ── Edit modal ── */}
      {editOpen && (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditOpen(false)}
          onSaved={setProfile}
        />
      )}
    </div>
  );
}
