import { getNotificationType } from "@/lib/notificationView";
import { getFirstPage, getPage } from "@/lib/paging";

// How many the bell shows.
const BELL_SIZE = 8;

// The name comes from the comment that the notification is about. Votes are private, so an
// upvote has no name. The title is missing when the viewer has blocked the post's author.
const NOTIFICATION_COLUMNS = `
  id, type, is_read, created_at, post_id, comment_id,
  posts:readable_posts(title),
  communities(name),
  comments(profiles:public_profiles!comments_author_id_fkey(username))
`;

const NEWEST_FIRST = [
  { name: "created_at", ascending: false },
  { name: "id", ascending: false },
];

function requestNotifications(supabase, userId) {
  return supabase
    .from("notifications")
    .select(NOTIFICATION_COLUMNS)
    .eq("user_id", userId);
}

// A notification the way NotificationRow needs it.
function toNotification({ posts, comments, communities, ...notification }) {
  return {
    ...notification,
    post_title: posts?.title ?? null,
    actor_name: comments?.profiles?.username ?? null,
    community_name: communities?.name ?? null,
  };
}

// Loads one page of notifications, on the server or in the browser. `show` is the list from
// lib/notificationView.js. `options` are the ones of getPage in lib/paging.js.
export async function getNotificationPage(supabase, { userId, show }, options) {
  const type = getNotificationType(show);
  let request = requestNotifications(supabase, userId);
  if (show === "unread") request = request.eq("is_read", false);
  if (type) request = request.eq("type", type);

  const { items, ...page } = await getPage(request, NEWEST_FIRST, options);
  return { ...page, items: items.map(toNotification) };
}

// The first page, for the server (see getFirstPage in lib/paging.js).
export function getFirstNotificationPage(supabase, query) {
  return getFirstPage(getNotificationPage, supabase, query);
}

// What the bell needs: the newest notifications, and how many are unread. That number also
// counts the ones that aren't loaded.
export async function getBellContent(supabase, userId) {
  const [newest, unread] = await Promise.all([
    requestNotifications(supabase, userId)
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(BELL_SIZE),
    supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false),
  ]);

  const error = newest.error ?? unread.error;
  if (error) throw new Error(`Could not load the notifications: ${error.message}`);

  return { newest: newest.data.map(toNotification), unreadCount: unread.count };
}

// Marks the notification with this `id` as read, or every one that came `until` a time.
export async function saveAsRead(supabase, userId, { id, until }) {
  const request = supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);

  const { error } = await (id ? request.eq("id", id) : request.lte("created_at", until));
  if (error) throw new Error(`Could not mark as read: ${error.message}`);
}
