"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import CommunitiesEmptyState from "@/components/communities/CommunitiesEmptyState";
import CommunityCard from "@/components/communities/CommunityCard";
import LoadMore from "@/components/posts/LoadMore";
import { TRENDING_DAYS } from "@/lib/trending";
import { useCommunities } from "@/lib/useCommunities";

// What the page says for each list (see lib/communityView.js).
const HEADERS = {
  name: { title: "Communities", text: "Every community, from A to Z." },
  top: {
    title: "Trending communities",
    text: `Ranked by how many people posted or commented there in the last ${TRENDING_DAYS} days.`,
  },
  new: { title: "New communities", text: "Every community, the newest first." },
};

// `query` and `firstPage` are for useCommunities.
export default function CommunitiesPage({ query, firstPage }) {
  const { communities, hasMore, status, loadMore } = useCommunities({ query, firstPage });
  const { title, text } = HEADERS[query.sort];
  const isEmpty = communities.length === 0 && !hasMore;

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 font-[family-name:Syne,sans-serif] sm:px-6 sm:py-10">
      <div className="mb-9 flex flex-col items-start gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="mb-1.5 text-[28px] leading-tight font-bold tracking-[-0.03em] text-mv-text">
            {title}
          </h1>
          <p className="text-sm text-mv-muted">{text}</p>
        </div>
        <Link
          href="/communities/create"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-[10px] bg-mv-primary px-4.5 py-2.5 text-[13px] font-semibold tracking-[0.02em] text-mv-text transition hover:opacity-90 active:scale-[0.97]"
        >
          <Plus size={16} aria-hidden="true" />
          Create
        </Link>
      </div>

      {isEmpty ? (
        <CommunitiesEmptyState sort={query.sort} />
      ) : (
        <>
          <ul className="grid gap-4 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
            {communities.map((community, index) => (
              <CommunityCard key={community.id} community={community} index={index} />
            ))}
          </ul>
          <LoadMore
            status={status}
            hasMore={hasMore}
            onLoadMore={loadMore}
            itemName="communities"
            endMessage="That's the end of the list"
          />
        </>
      )}
    </div>
  );
}
