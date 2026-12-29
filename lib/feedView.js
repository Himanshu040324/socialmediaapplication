import { isSort } from "@/lib/feed";
import { isUuid } from "@/lib/validation";

// The tab, filter and flair of a feed, as they are in its address.
const DEFAULT_VIEW = { sort: "hot", filter: "all", flair: null };

// Anything unknown in the address falls back to the default.
export function parseFeedView({ sort, filter, flair }) {
  return {
    sort: isSort(sort) ? sort : DEFAULT_VIEW.sort,
    filter: filter === "joined" ? filter : DEFAULT_VIEW.filter,
    flair: isUuid(flair) ? flair : DEFAULT_VIEW.flair,
  };
}

// For example "/feed?sort=top". Defaults are left out.
export function getFeedHref(pathname, view) {
  const changed = Object.entries(view).filter(
    ([name, value]) => value !== DEFAULT_VIEW[name],
  );

  return changed.length > 0
    ? `${pathname}?${new URLSearchParams(changed)}`
    : pathname;
}
