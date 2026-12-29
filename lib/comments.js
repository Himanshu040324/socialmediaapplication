// The columns CommentSection needs. Use it everywhere comments are loaded for that
// component, so a comment looks the same before and after a reload.
export const COMMENT_COLUMNS = `
  id, body, created_at, author_id, parent_comment_id, is_removed, score,
  profiles:public_profiles!comments_author_id_fkey(username),
  comment_votes(user_id, value)
`;
