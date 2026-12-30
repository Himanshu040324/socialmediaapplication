import { isPersonBlocked } from "@/lib/blocks";
import { sanitizePostHtml } from "@/lib/sanitizeHtml";
import { isUuid } from "@/lib/validation";
import { getUserVote } from "@/lib/votes";

const POST_COLUMNS = `
  id, title, body, image_url, link_url, type, created_at, edited_at, deleted_at,
  is_removed, author_id, author_is_blocked, score,
  profiles:public_profiles!posts_author_id_fkey(username),
  communities(id, name),
  votes(user_id, value),
  bookmarks(user_id),
  flairs(id, name, color)
`;

// A post for its own page, or null when it doesn't exist or its author is blocked (see
// getBlockedPost). `html` is safe to show. `author_is_blocked` can only be true for
// moderators and admins.
export async function getPost(supabase, id, viewerId) {
  if (!isUuid(id)) return null;

  const { data, error } = await supabase
    .from("readable_posts")
    .select(POST_COLUMNS)
    .eq("id", id)
    .eq("votes.user_id", viewerId)
    .eq("bookmarks.user_id", viewerId)
    .maybeSingle();

  if (error) throw new Error(`Could not load the post: ${error.message}`);
  if (!data) return null;

  const { body, communities, profiles, flairs, votes, bookmarks, ...post } = data;

  return {
    ...post,
    html: body ? sanitizePostHtml(body) : "",
    community: communities,
    authorName: profiles?.username ?? null,
    flair: flairs ?? null,
    userVote: getUserVote(votes, viewerId),
    isBookmarked: bookmarks.length > 0,
  };
}

// What is left of a post for someone who has blocked its author and may not see it, or null
// when it is gone for another reason.
export async function getBlockedPost(supabase, id, viewerId) {
  if (!isUuid(id)) return null;

  const { data, error } = await supabase
    .from("posts")
    .select(
      `
      id, deleted_at, is_removed, author_id,
      profiles:public_profiles!posts_author_id_fkey(username),
      communities(id, name)
    `,
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Could not load the post: ${error.message}`);
  if (!data?.profiles) return null;

  const { communities, profiles, ...post } = data;
  const isBlocked = await isPersonBlocked(supabase, {
    viewerId,
    personId: post.author_id,
  });

  return isBlocked
    ? {
        ...post,
        community: communities,
        authorName: profiles.username,
        author_is_blocked: true,
        isHidden: true,
      }
    : null;
}
