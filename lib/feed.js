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
  is_removed, is_pinned, author_id, comment_count,
  profiles:public_profiles!posts_author_id_fkey(username),
  flairs(id, name, color),
  votes(user_id, value),
  bookmarks(user_id)
`;

const COMMUNITY_COLUMNS = "communities(id, name)";

// "!inner" leaves out the posts from communities the viewer hasn't joined.
const JOINED_COMMUNITY_COLUMNS =
  "communities!inner(id, name, community_members!inner(user_id))";

// Last saved first. Two bookmarks never have the same place here either.
const BOOKMARK_ORDER = [
  { name: "created_at", ascending: false },
  { name: "post_id", ascending: false },
];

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
function toPost(row, viewerId) {
  const { body, communities, profiles, flairs, votes, bookmarks, comment_count, ...post } = row;

  return {
    ...post,
    snippet: getSnippet(body),
    communityName: communities?.name ?? null,
    authorName: profiles?.username ?? null,
    flair: flairs ?? null,
    userVote: getUserVote(votes, viewerId),
    isBookmarked: bookmarks.length > 0,
    commentCount: comment_count,
  };
}

// The post of a bookmark. The title of a removed post stays out, because the title can be
// the reason why it was removed.
function toBookmarkedPost({ post }, viewerId) {
  return toPost(post.is_removed ? { ...post, title: null } : post, viewerId);
}

function requestPosts(supabase, query) {
  const { viewerId, joinedOnly } = query;
  const community = joinedOnly ? JOINED_COMMUNITY_COLUMNS : COMMUNITY_COLUMNS;

  const request = applyFilters(
    supabase.from("readable_posts").select(`${POST_COLUMNS}, ${community}`),
    query,
  )
    .eq("votes.user_id", viewerId)
    .eq("bookmarks.user_id", viewerId);

  return joinedOnly
    ? request.eq("communities.community_members.user_id", viewerId)
    : request;
}

// The viewer's bookmarks, each with its post. This includes posts that were deleted or
// removed later, so that people can still take those off their list.
function requestBookmarks(supabase, { viewerId }) {
  return supabase
    .from("bookmarks")
    .select(
      `created_at, post_id,
      post:readable_posts!inner(${POST_COLUMNS}, deleted_at, ${COMMUNITY_COLUMNS})`,
    )
    .eq("user_id", viewerId)
    .eq("post.votes.user_id", viewerId)
    .eq("post.bookmarks.user_id", viewerId);
}

// Loads one page of the rows that `request` asks for.
async function getPage(request, order, { cursor = null, signal } = {}) {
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
    rows,
    cursor: last ? Object.fromEntries(order.map(({ name }) => [name, last[name]])) : null,
    hasMore: data.length > PAGE_SIZE,
  };
}

// Loads one page of posts, on the server or in the browser.
//
// `query` says which posts: `viewerId` is required, and either `bookmarkedOnly` for the
// viewer's bookmarks or `sort` for all other lists. With `sort`, `joinedOnly`,
// `communityId`, `flairId`, `authorId` and `includeRemoved` are optional.
//
// `options` can have a `signal` to stop the request, and the `cursor` that came with the
// page before it. Leave the cursor out for the first page.
export async function getFeedPage(supabase, query, options) {
  const { rows, ...page } = query.bookmarkedOnly
    ? await getPage(requestBookmarks(supabase, query), BOOKMARK_ORDER, options)
    : await getPage(requestPosts(supabase, query), getOrder(query), options);
  const convert = query.bookmarkedOnly ? toBookmarkedPost : toPost;

  return { ...page, posts: rows.map((row) => convert(row, query.viewerId)) };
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
