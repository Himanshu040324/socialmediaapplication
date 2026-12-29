import { rememberComment } from "@/lib/postChanges";
import { getRateLimitError } from "@/lib/rateLimits";
import { getCommentError } from "@/lib/validation";

const SAVE_ERROR = "Failed to post comment. Try again.";

// The columns CommentSection needs. Use it everywhere comments are loaded for that
// component, so a comment looks the same before and after a reload.
export const COMMENT_COLUMNS = `
  id, body, created_at, author_id, parent_comment_id, is_removed, score,
  profiles:public_profiles!comments_author_id_fkey(username),
  comment_votes(user_id, value)
`;

// Saves a comment. Leave out `parentId` for one that isn't a reply. Returns the
// comment the way CommentSection needs it, or an error to show.
export async function addComment(supabase, { body, postId, authorId, parentId = null }) {
  const lengthError = getCommentError(body);
  if (lengthError) return { error: lengthError };

  const { data, error } = await supabase
    .from("comments")
    .insert({
      body,
      post_id: postId,
      author_id: authorId,
      parent_comment_id: parentId,
    })
    .select(COMMENT_COLUMNS)
    .single();

  if (error) return { error: getRateLimitError(error) ?? SAVE_ERROR };

  rememberComment(postId);
  return { comment: data };
}
