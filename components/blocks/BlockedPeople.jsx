"use client";

import UnblockButton from "@/components/blocks/UnblockButton";
import ContentLink from "@/components/navigation/ContentLink";
import LoadMore from "@/components/posts/LoadMore";
import { getBlockedPage } from "@/lib/blocks";
import { usePagedList } from "@/lib/usePagedList";

// These items don't need the two steps that usePagedList has for changes.
const keep = (people) => people;

function EmptyState() {
  return (
    <div className="rounded-2xl border border-mv-border bg-mv-surface px-4 py-14 text-center">
      <p className="text-sm font-medium text-mv-muted">You haven&apos;t blocked anyone</p>
      <p className="mt-1 text-xs text-mv-muted">
        You can block someone on their profile, or in the menu of a post or comment.
      </p>
    </div>
  );
}

function PersonRow({ person, onUnblocked }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <ContentLink
        href={`/u/${person.name}`}
        className="min-w-0 text-sm font-semibold text-mv-accent transition-colors wrap-anywhere hover:text-mv-text"
      >
        u/{person.name}
      </ContentLink>
      <UnblockButton person={person} onUnblocked={onUnblocked} />
    </li>
  );
}

// `query` and `firstPage` are for usePagedList.
export default function BlockedPeople({ query, firstPage }) {
  const { items, hasMore, status, loadMore, changeItems } = usePagedList({
    // The list stays when someone is unblocked, so that people keep their place.
    listKey: query.viewerId,
    query,
    firstPage,
    loadPage: getBlockedPage,
    markLoaded: keep,
    applyLaterChanges: keep,
  });

  function takeOut(personId) {
    changeItems((people) => people.filter(({ id }) => id !== personId));
  }

  if (items.length === 0 && !hasMore) return <EmptyState />;

  return (
    <>
      {items.length > 0 && (
        <ul className="divide-y divide-mv-border rounded-2xl border border-mv-border bg-mv-surface">
          {items.map((person) => (
            <PersonRow
              key={person.id}
              person={person}
              onUnblocked={() => takeOut(person.id)}
            />
          ))}
        </ul>
      )}
      <LoadMore
        status={status}
        hasMore={hasMore}
        onLoadMore={loadMore}
        itemName="people"
        endMessage=""
      />
    </>
  );
}
