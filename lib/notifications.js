// What the notification lists need. The name comes from the comment that the
// notification is about. Votes are private, so an upvote has no name.
export const NOTIFICATION_COLUMNS = `
  id, type, is_read, created_at, post_id, comment_id,
  posts(title),
  comments(profiles:public_profiles!comments_author_id_fkey(username))
`;

// A notification the way NotificationRow needs it.
export function toNotification({ posts, comments, ...notification }) {
  return {
    ...notification,
    post_title: posts?.title ?? null,
    actor_name: comments?.profiles?.username ?? null,
  };
}
