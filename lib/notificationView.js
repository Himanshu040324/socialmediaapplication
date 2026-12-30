import { getCommentHref } from "@/lib/commentLink";

export const NOTIFICATIONS_PATH = "/notifications";

// The lists of notifications by their name in the address. `type` is the one in the
// database.
const VIEWS = new Map([
  ["all", { label: "All" }],
  ["unread", { label: "Unread" }],
  ["upvotes", { label: "Upvotes", type: "post_upvote" }],
  ["comments", { label: "Comments", type: "post_comment" }],
  ["replies", { label: "Replies", type: "comment_reply" }],
  ["mentions", { label: "Mentions", type: "mention" }],
]);
const DEFAULT_VIEW = "all";

export const NOTIFICATION_TABS = [...VIEWS].map(([show, { label }]) => ({ show, label }));

// `value` is what the address has for "show". Anything unclear falls back to the default.
export function parseNotificationView(value) {
  return VIEWS.has(value) ? value : DEFAULT_VIEW;
}

export function getNotificationType(show) {
  return VIEWS.get(show).type;
}

// For example "/notifications?show=unread". The default is left out.
export function getNotificationsHref(show) {
  return show === DEFAULT_VIEW ? NOTIFICATIONS_PATH : `${NOTIFICATIONS_PATH}?show=${show}`;
}

// The title of the page with one of the lists.
export function getNotificationsTitle(show) {
  return show === DEFAULT_VIEW ? "Notifications" : `Notifications: ${VIEWS.get(show).label}`;
}

// The page that a notification is about.
export function getNotificationHref({
  post_id: postId,
  comment_id: commentId,
  community_name: communityName,
}) {
  if (communityName) return `/c/${communityName}`;
  if (!postId) return NOTIFICATIONS_PATH;
  return commentId ? getCommentHref(postId, commentId) : `/post/${postId}`;
}
