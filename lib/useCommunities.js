"use client";

import { getCommunityPage } from "@/lib/communities";
import { applyLaterChanges, noteArrival } from "@/lib/membershipChanges";
import { usePagedList } from "@/lib/usePagedList";

function markLoaded(communities) {
  for (const { membership } of communities) noteArrival(membership);
  return communities;
}

// Shows what the user joined or left since these communities arrived.
function updateMemberships(communities) {
  return markLoaded(
    communities.map((community) => ({
      ...community,
      membership: applyLaterChanges(community.id, community.membership),
    })),
  );
}

// A list of communities that loads the next page when `loadMore` is called. `query` is
// the one that `firstPage` was loaded with (see lib/communities.js).
export function useCommunities({ query, firstPage }) {
  const { items, hasMore, status, loadMore } = usePagedList({
    // Every new first page starts the list again, so opening the same list once more
    // brings the newest one.
    listKey: firstPage,
    query,
    firstPage,
    loadPage: getCommunityPage,
    markLoaded,
    applyLaterChanges: updateMemberships,
  });

  return { communities: items, hasMore, status, loadMore };
}
