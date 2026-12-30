import { getFirstPage, getPage, PAGE_SIZE } from "@/lib/paging";
import { getTrendingRanking } from "@/lib/trending";

const COMMUNITY_COLUMNS = `
  id, name, description, avatar_url, created_at,
  members:community_members(count),
  joined:community_members(user_id)
`;

// The orders that the database sorts. Names are unique, so they need no second column.
const ORDERS = new Map([
  ["name", [{ name: "name", ascending: true }]],
  [
    "new",
    [
      { name: "created_at", ascending: false },
      { name: "id", ascending: false },
    ],
  ],
]);

function requestCommunities(supabase, viewerId) {
  return supabase
    .from("communities")
    .select(COMMUNITY_COLUMNS)
    .eq("joined.user_id", viewerId);
}

// A community the way CommunityCard needs it. `membership` can be brought up to date
// with lib/membershipChanges.js.
function toCommunity({ id, name, description, avatar_url, members, joined }) {
  return {
    id,
    name,
    description,
    avatarUrl: avatar_url,
    membership: { isMember: joined.length > 0, memberCount: members[0].count },
  };
}

// The cursor is the part of the ranking that hasn't been shown yet. So the order stays
// the same while someone scrolls, and no community comes twice or gets skipped.
async function getTrendingPage(supabase, { viewerId }, { cursor, signal } = {}) {
  const ranking = cursor ?? (await getTrendingRanking(supabase, { signal }));
  const ranked = ranking.slice(0, PAGE_SIZE);

  let request = requestCommunities(supabase, viewerId).in(
    "id",
    ranked.map(({ id }) => id),
  );
  if (signal) request = request.abortSignal(signal);

  const { data, error } = await request;
  if (error) throw new Error(`Could not load the communities: ${error.message}`);

  const communities = new Map(data.map((row) => [row.id, toCommunity(row)]));

  return {
    // A community that was deleted in the meantime is no longer there.
    items: ranked
      .filter(({ id }) => communities.has(id))
      .map(({ id, activePeople }) => ({ ...communities.get(id), activePeople })),
    cursor: ranking.slice(PAGE_SIZE),
    hasMore: ranking.length > PAGE_SIZE,
  };
}

// Loads one page of communities, on the server or in the browser. `query` has the
// `viewerId` and the `sort` from lib/communityView.js. `options` are the ones of getPage
// in lib/paging.js.
export async function getCommunityPage(supabase, query, options) {
  if (query.sort === "top") return getTrendingPage(supabase, query, options);

  const request = requestCommunities(supabase, query.viewerId);
  const { items, ...page } = await getPage(request, ORDERS.get(query.sort), options);

  return { ...page, items: items.map(toCommunity) };
}

// The first page, for the server (see getFirstPage in lib/paging.js).
export function getFirstCommunityPage(supabase, query) {
  return getFirstPage(getCommunityPage, supabase, query);
}
