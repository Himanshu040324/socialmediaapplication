"use client";

import ContentLink from "@/components/navigation/ContentLink";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import TimeAgo from "@/components/TimeAgo";
import { scrollToOpenComment } from "@/lib/commentLink";
import { getNotificationHref } from "@/lib/notificationView";

const ICONS = {
  post_upvote: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M7 2L13 9H1L7 2Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill="currentColor" />
    </svg>
  ),
  post_comment: (
    <svg width="14" height="14" viewBox="0 0 13 13" fill="none">
      <path d="M1 1h11v8H7.5L5 12V9H1V1z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
    </svg>
  ),
  comment_reply: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M2 4h10M2 4l3-3M2 4l3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 10H2M12 10l-3-3M12 10l-3 3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  mention: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="7" cy="7" r="2" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ),
  moderator_added: (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
      <path d="M7 1.5L2 4v3.5C2 10.54 4.24 13 7 13s5-2.46 5-5.5V4L7 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  ),
};

const COLORS = {
  post_upvote: "text-mv-primary bg-mv-primary/10",
  post_comment: "text-mv-accent bg-mv-accent/10",
  comment_reply: "text-mv-muted bg-mv-surface-2",
  mention: "text-mv-pink bg-mv-pink/10",
  moderator_added: "text-mv-primary bg-mv-primary/10",
};

const ACTIONS = {
  post_comment: "commented on your post",
  comment_reply: "replied to your comment",
  mention: "mentioned you in a comment",
};

function NotificationText({ notification }) {
  const { type, actor_name: actor } = notification;
  if (type === "post_upvote") return "Someone upvoted your post";
  if (type === "moderator_added") {
    return (
      <>
        You&apos;re now a moderator of{" "}
        <span className="font-semibold text-mv-text wrap-anywhere">
          c/{notification.community_name}
        </span>
      </>
    );
  }
  if (!ACTIONS[type]) return "New notification";

  return (
    <>
      <span className="font-semibold text-mv-text">u/{actor ?? "deleted"}</span> {ACTIONS[type]}
    </>
  );
}

// One notification, for the bell (`compact`) and the notifications page. It opens the post,
// comment or community that it is about. `onOpen` runs when it is clicked.
export default function NotificationRow({ notification, compact = false, onOpen }) {
  const { isRead, markRead } = useNotifications();
  const isUnread = !isRead(notification);

  function handleClick(event) {
    markRead(notification);
    scrollToOpenComment(event.currentTarget);
    onOpen?.();
  }

  return (
    <ContentLink
      href={getNotificationHref(notification)}
      onClick={handleClick}
      className={`flex items-start gap-3 px-4 transition-colors hover:bg-mv-surface-2
        ${isUnread ? "bg-mv-surface-2/60" : ""}
        ${compact ? "py-2.5" : "py-3"}`}
    >
      {/* Type icon */}
      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${COLORS[notification.type] ?? "text-mv-dim bg-mv-surface-2"}`}>
        {ICONS[notification.type]}
      </div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className="text-xs text-mv-muted leading-relaxed">
          <NotificationText notification={notification} />
        </p>
        {!compact && notification.post_title && (
          <p className="text-xs text-mv-dim mt-0.5 truncate">
            &quot;{notification.post_title}&quot;
          </p>
        )}
        <p className="text-xs text-mv-dim mt-0.5">
          <TimeAgo date={notification.created_at} />
        </p>
      </div>

      {/* Unread dot */}
      {isUnread && (
        <div className="w-2 h-2 rounded-full bg-mv-primary shrink-0 mt-1.5">
          <span className="sr-only">Unread</span>
        </div>
      )}
    </ContentLink>
  );
}
