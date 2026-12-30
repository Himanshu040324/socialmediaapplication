// Which list of communities is shown, as it is in the address.
export const COMMUNITIES_PATH = "/communities";

// By name, by recent activity ("Trending") and by date, each with the title of its page.
const TITLES = new Map([
  ["name", "Communities"],
  ["top", "Trending communities"],
  ["new", "New communities"],
]);
const DEFAULT_SORT = "name";

// `value` is what the address has for "sort": nothing, a text, or a list when it is
// there more than once. Anything unclear falls back to the default.
export function parseCommunitySort(value) {
  const [sort, ...others] = [value].flat();
  return TITLES.has(sort) && others.length === 0 ? sort : DEFAULT_SORT;
}

export function getCommunitiesTitle(sort) {
  return TITLES.get(sort);
}

// For example "/communities?sort=new". The default is left out.
export function getCommunitiesHref(sort) {
  return sort === DEFAULT_SORT ? COMMUNITIES_PATH : `${COMMUNITIES_PATH}?sort=${sort}`;
}
