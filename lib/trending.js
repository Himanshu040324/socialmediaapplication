// Trending communities are the ones where the most different people posted or commented
// in this many days. One person counts once, so nobody can push a community up by
// posting a lot. Votes don't count, because they are private.
export const TRENDING_DAYS = 7;

const DAY_IN_MS = 24 * 60 * 60 * 1000;
const MAX_COMMUNITIES = 100;

// The API can't sort communities by a count, so the ranking is made here from the last
// posts and comments. This is the most rows of each that Supabase sends at once. When
// there are more in those days, only the newest ones count.
const MAX_ROWS = 1000;

// Nobody can be counted for something that was removed or deleted, or that belonged to
// an account that is gone.
function onlyRecent(request, { since, signal }) {
  const recent = request
    .eq("is_removed", false)
    .is("deleted_at", null)
    .not("author_id", "is", null)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(MAX_ROWS);

  return signal ? recent.abortSignal(signal) : recent;
}

async function getRecentPosts(supabase, options) {
  const { data, error } = await onlyRecent(
    supabase.from("posts").select("community_id, author_id, created_at"),
    options,
  );
  if (error) throw new Error(`Could not load the last posts: ${error.message}`);

  return data;
}

async function getRecentComments(supabase, options) {
  const { data, error } = await onlyRecent(
    supabase
      .from("comments")
      .select("author_id, created_at, posts!inner(community_id)")
      .eq("posts.is_removed", false)
      .is("posts.deleted_at", null),
    options,
  );
  if (error) throw new Error(`Could not load the last comments: ${error.message}`);

  return data.map(({ posts, ...comment }) => ({
    ...comment,
    community_id: posts.community_id,
  }));
}

function groupByCommunity(activity) {
  const communities = new Map();

  for (const { community_id: id, author_id: person, created_at: time } of activity) {
    const community = communities.get(id) ?? { id, people: new Set(), lastActive: time };
    community.people.add(person);
    if (time > community.lastActive) community.lastActive = time;
    communities.set(id, community);
  }

  return [...communities.values()];
}

// The highest value first. The times all have the same format, so they sort as text.
function compare(a, b) {
  if (a === b) return 0;
  return a > b ? -1 : 1;
}

// The most people first, then the last one with something new. The id decides when even
// that is the same.
function compareCommunities(a, b) {
  return (
    compare(a.people.size, b.people.size) ||
    compare(a.lastActive, b.lastActive) ||
    compare(a.id, b.id)
  );
}

// The ids of the trending communities in their order, each with the number of people.
export async function getTrendingRanking(supabase, { signal } = {}) {
  const since = new Date(Date.now() - TRENDING_DAYS * DAY_IN_MS).toISOString();
  const [posts, comments] = await Promise.all([
    getRecentPosts(supabase, { since, signal }),
    getRecentComments(supabase, { since, signal }),
  ]);

  return groupByCommunity([...posts, ...comments])
    .sort(compareCommunities)
    .slice(0, MAX_COMMUNITIES)
    .map(({ id, people }) => ({ id, activePeople: people.size }));
}
