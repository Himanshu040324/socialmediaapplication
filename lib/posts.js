import { sanitizePostHtml } from "@/lib/sanitizeHtml";
import { isUuid } from "@/lib/validation";
import { getUserVote } from "@/lib/votes";

const POST_COLUMNS = `
  id, title, body, image_url, link_url, type, created_at, edited_at, deleted_at,
  is_removed, author_id, score,
  profiles:public_profiles!posts_author_id_fkey(username),
  communities(id, name, created_by),
  votes(user_id, value),
  bookmarks(user_id),
  flairs(id, name, color)
`;

// A post for its own page, or null when it doesn't exist. `html` is safe to show.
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
