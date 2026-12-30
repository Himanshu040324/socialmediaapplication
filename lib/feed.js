import { getTextFromHtml } from "@/lib/htmlText";
import { getFirstPage, getPage } from "@/lib/paging";
import { getUserVote } from "@/lib/votes";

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
  is_removed, is_pinned, author_id, author_is_blocked, comment_count,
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

  // A community keeps its pinned posts on top. Its moderators also see the removed
  // ones, at the end.
  if (communityId) order.unshift({ name: "is_pinned", ascending: false });
  if (communityId && includeRemoved) {
    order.unshift({ name: "is_removed", ascending: true });
  }

  return order;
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

// A post the way PostCard needs it. `author_is_blocked` can only be true for moderators and
// admins. Other people don't get posts by someone they blocked.
function toPost(row, viewerId) {
  const { body, communities, profiles, flairs, votes, bookmarks, comment_count, ...post } = row;

  return {
    ...post,
    isOwn: post.author_id === viewerId,
    snippet: getSnippet(body),
    communityName: communities?.name ?? null,
    authorName: profiles?.username ?? null,
    flair: flairs ?? null,
    userVote: getUserVote(votes, viewerId),
    isBookmarked: bookmarks.length > 0,
    commentCount: comment_count,
  };
}

// The post of a bookmark. It is missing when the viewer has blocked its author since. The
// title of a removed post stays out, because the title can be the reason why it was removed.
function toBookmarkedPost({ post_id, post }, viewerId) {
  if (!post) return { id: post_id, isHidden: true, isBookmarked: true };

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
// removed later, or whose author was blocked, so that people can still take those off their
// list.
function requestBookmarks(supabase, { viewerId }) {
  return supabase
    .from("bookmarks")
    .select(
      `created_at, post_id,
      post:readable_posts(${POST_COLUMNS}, deleted_at, ${COMMUNITY_COLUMNS})`,
    )
    .eq("user_id", viewerId)
    .eq("post.votes.user_id", viewerId)
    .eq("post.bookmarks.user_id", viewerId);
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
  const { items, ...page } = query.bookmarkedOnly
    ? await getPage(requestBookmarks(supabase, query), BOOKMARK_ORDER, options)
    : await getPage(requestPosts(supabase, query), getOrder(query), options);
  const convert = query.bookmarkedOnly ? toBookmarkedPost : toPost;

  return { ...page, items: items.map((row) => convert(row, query.viewerId)) };
}

// The first page, for the server (see getFirstPage in lib/paging.js).
export function getFirstFeedPage(supabase, query) {
  return getFirstPage(getFeedPage, supabase, query);
}

// How many posts the viewer can see in total, or null when they couldn't be counted.
export async function getPostCount(supabase, query) {
  const { count, error } = await applyFilters(
    supabase.from("readable_posts").select("id", { count: "exact", head: true }),
    query,
  );

  if (error) console.error("Could not count the posts:", error.message);
  return error ? null : count;
}
