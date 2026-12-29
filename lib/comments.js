import { rememberComment } from "@/lib/postChanges";
import { getRateLimitError } from "@/lib/rateLimits";
import { getCommentError } from "@/lib/validation";

const SAVE_ERROR = "Failed to post comment. Try again.";

// The database refuses a comment when the post or the comment above it was deleted,
// or when the person was banned.
const REFUSED_CODE = "42501";
const REFUSED_ERROR = "You can no longer comment here. Reload the page.";

// The columns CommentSection needs besides `body`, which only `readable_comments`
// has. Both functions below use it, so a comment looks the same before and after a
// reload.
const COMMENT_COLUMNS = `
  id, created_at, edited_at, deleted_at, author_id, parent_comment_id,
  is_removed, score,
  profiles:public_profiles!comments_author_id_fkey(username),
  comment_votes(user_id, value)
`;

// Every comment on a post, oldest first. The body is null when a comment was removed
// and the viewer may not read it.
export async function getComments(supabase, postId, viewerId) {
  const { data, error } = await supabase
    .from("readable_comments")
    .select(`${COMMENT_COLUMNS}, body`)
    .eq("post_id", postId)
    .eq("comment_votes.user_id", viewerId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(`Could not load the comments: ${error.message}`);
  return data;
}

// How many comments there are. A deleted one that is only shown for its replies
// doesn't count.
export function countComments(comments) {
  return comments.filter((comment) => !comment.deleted_at).length;
}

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

  if (error?.code === REFUSED_CODE) return { error: REFUSED_ERROR };
  if (error) return { error: getRateLimitError(error) ?? SAVE_ERROR };

  rememberComment(postId);
  return { comment: { ...data, body } };
}
