import { getTextFromHtml } from "@/lib/htmlText";
import { getUserVote } from "@/lib/votes";

const PAGE_SIZE = 20;
const SNIPPET_MAX_LENGTH = 400;

// The columns that put the posts in order, highest first. The last one is always
// `id`, so two posts never have the same place.
const SORT_COLUMNS = new Map([
  ["hot", ["hot_rank", "id"]],
  ["new", ["created_at", "id"]],
  ["top", ["score", "created_at", "id"]],
]);

const POST_COLUMNS = `
  id, title, body, image_url, link_url, type, created_at, score, hot_rank,
  is_removed, is_pinned, author_id,
  profiles:public_profiles!posts_author_id_fkey(username),
  flairs(id, name, color),
  votes(user_id, value),
  comments(count)
`;

const COMMUNITY_COLUMNS = "communities(id, name)";

// "!inner" leaves out the posts from communities the viewer hasn't joined.
const JOINED_COMMUNITY_COLUMNS =
  "communities!inner(id, name, community_members!inner(user_id))";

export function isSort(value) {
  return SORT_COLUMNS.has(value);
}

function getOrder({ sort, communityId, includeRemoved }) {
  const order = SORT_COLUMNS.get(sort).map((name) => ({ name, ascending: false }));

  // A community keeps its pinned posts on top. Its creator also sees the removed
  // ones, at the end.
  if (communityId) order.unshift({ name: "is_pinned", ascending: false });
  if (communityId && includeRemoved) {
    order.unshift({ name: "is_removed", ascending: true });
  }

  return order;
}

// Matches the posts after the one that `cursor` was made from. For the columns a,
// b and c that is: a comes after, or a is the same and b comes after, or a and b
// are the same and c comes after.
function getAfterFilter(order, cursor) {
  const compare = (name, operator) => `${name}.${operator}."${cursor[name]}"`;

  return order
    .map(({ name, ascending }, index) => {
      const same = order.slice(0, index).map((column) => compare(column.name, "eq"));
      return `and(${[...same, compare(name, ascending ? "gt" : "lt")].join(",")})`;
    })
    .join(",");
}

function applyFilters(request, { communityId, flairId, authorId, includeRemoved }) {
  if (communityId) request = request.eq("community_id", communityId);
  if (flairId) request = request.eq("flair_id", flairId);
  if (authorId) request = request.eq("author_id", authorId);
  if (!includeRemoved) request = request.eq("is_removed", false);

  return request.is("deleted_at", null);
}

// The start of a post's text, without its HTML tags. It is only safe as text.
export function getSnippet(html) {
  return html ? getTextFromHtml(html).slice(0, SNIPPET_MAX_LENGTH) : null;
}

// A post the way PostCard needs it.
function toPost({ body, communities, profiles, flairs, votes, comments, ...post }, viewerId) {
  return {
    ...post,
    snippet: getSnippet(body),
    communityName: communities?.name ?? null,
    authorName: profiles?.username ?? null,
    flair: flairs ?? null,
    userVote: getUserVote(votes, viewerId),
    commentCount: comments[0]?.count ?? 0,
  };
}

// Loads one page of posts, on the server or in the browser.
//
// `query` says which posts: `viewerId` and `sort` are required. `joinedOnly`,
// `communityId`, `flairId`, `authorId` and `includeRemoved` are optional.
// `cursor` comes from the page before it. Leave it out for the first page.
export async function getFeedPage(supabase, query, { cursor = null, signal } = {}) {
  const { viewerId, joinedOnly } = query;
  const order = getOrder(query);
  const community = joinedOnly ? JOINED_COMMUNITY_COLUMNS : COMMUNITY_COLUMNS;

  let request = applyFilters(
    supabase.from("posts").select(`${POST_COLUMNS}, ${community}`),
    query,
  )
    .eq("votes.user_id", viewerId)
    .is("comments.deleted_at", null);

  if (joinedOnly) {
    request = request.eq("communities.community_members.user_id", viewerId);
  }

  for (const { name, ascending } of order) {
    request = request.order(name, { ascending });
  }

  if (cursor) {
    // The second filter already covers the first one, but with only that one the
    // database would read the index from the top for every page.
    const [first] = order;
    request = request
      .filter(first.name, first.ascending ? "gte" : "lte", cursor[first.name])
      .or(getAfterFilter(order, cursor));
  }

  if (signal) request = request.abortSignal(signal);

  // The extra post only tells whether there is a next page.
  const { data, error } = await request.limit(PAGE_SIZE + 1);
  if (error) throw new Error(`Could not load the posts: ${error.message}`);

  const rows = data.slice(0, PAGE_SIZE);
  const last = rows.at(-1);

  return {
    posts: rows.map((row) => toPost(row, viewerId)),
    cursor: last ? Object.fromEntries(order.map(({ name }) => [name, last[name]])) : null,
    hasMore: data.length > PAGE_SIZE,
  };
}

// The first page, for the server. When it can't be loaded, the page still opens
// and the list shows an error with a button to try again.
export async function getFirstFeedPage(supabase, query) {
  try {
    return await getFeedPage(supabase, query);
  } catch (error) {
    console.error(error.message);
    return { posts: [], cursor: null, hasMore: true, failed: true };
  }
}

// How many posts there are in total, or null when they couldn't be counted.
export async function getPostCount(supabase, query) {
  const { count, error } = await applyFilters(
    supabase.from("posts").select("id", { count: "exact", head: true }),
    query,
  );

  if (error) console.error("Could not count the posts:", error.message);
  return error ? null : count;
}
