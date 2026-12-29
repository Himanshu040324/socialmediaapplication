import { getUserVote } from "@/lib/votes";

// An author's posts, newest first, with the viewer's own vote on each one.
export async function getProfilePosts(
  supabase,
  { authorId, viewerId, includeRemoved = false },
) {
  let query = supabase
    .from("posts")
    .select(
      `
      id, title, body, image_url, link_url, type, created_at, score,
      communities(id, name),
      votes(user_id, value),
      comments(id)
    `,
    )
    .eq("author_id", authorId)
    .eq("votes.user_id", viewerId)
    .order("created_at", { ascending: false });

  if (!includeRemoved) query = query.eq("is_removed", false);

  const { data, error } = await query;
  if (error) throw new Error(`Could not load the posts: ${error.message}`);

  return data.map(({ votes, comments, ...post }) => ({
    ...post,
    userVote: getUserVote(votes, viewerId),
    commentCount: comments.length,
  }));
}
