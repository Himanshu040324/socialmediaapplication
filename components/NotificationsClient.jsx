"use client";

import { useEffect, useEffectEvent } from "react";
import Link from "next/link";
import NotificationRow from "@/components/notifications/NotificationRow";
import { useNotifications } from "@/components/notifications/NotificationsProvider";
import LoadMore from "@/components/posts/LoadMore";
import { getNotificationPage } from "@/lib/notifications";
import { getNotificationsHref, NOTIFICATION_TABS } from "@/lib/notificationView";
import { usePagedList } from "@/lib/usePagedList";

// A notification only changes when it is read, and useNotifications knows about that.
const keep = (notifications) => notifications;

function Tabs({ show, unreadCount }) {
  return (
    <nav
      aria-label="Kinds of notifications"
      className="flex items-center gap-1 mb-4 overflow-x-auto pb-1 border-b border-mv-border"
    >
      {NOTIFICATION_TABS.map((tab) => {
        const isShown = tab.show === show;

        return (
          <Link
            key={tab.show}
            href={getNotificationsHref(tab.show)}
            scroll={false}
            aria-current={isShown ? "page" : undefined}
            className={`flex items-center gap-1.5 px-3 pb-3 text-sm font-semibold whitespace-nowrap transition-all border-b-2 -mb-px
              ${
                isShown
                  ? "text-mv-text border-mv-primary"
                  : "text-mv-dim border-transparent hover:text-mv-muted"
              }`}
          >
            {tab.label}
            {tab.show === "unread" && unreadCount > 0 && (
              <span
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full
                  ${isShown ? "bg-mv-primary/15 text-mv-primary" : "bg-mv-surface-2 text-mv-dim"}`}
              >
                {unreadCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function EmptyState({ show }) {
  return (
    <div className="py-16 text-center">
      <div className="w-12 h-12 rounded-2xl bg-mv-surface-2 border border-mv-border flex items-center justify-center mx-auto mb-3">
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
          <path
            d="M10 2a6 6 0 00-6 6v3.5L2.5 13.5A1 1 0 003.4 15h13.2a1 1 0 00.9-1.5L16 11.5V8a6 6 0 00-6-6z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
            className="text-mv-dim"
          />
          <path
            d="M8 15a2 2 0 004 0"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            className="text-mv-dim"
          />
        </svg>
      </div>
      <p className="text-sm text-mv-muted font-medium">No notifications</p>
      <p className="text-xs text-mv-dim mt-1">
        {show === "unread" ? "You're all caught up!" : "Nothing here yet."}
      </p>
    </div>
  );
}

// `query` and `firstPage` are what the server loaded (see lib/notifications.js).
export default function NotificationsClient({ query, firstPage }) {
  const { unreadCount, version, markAllRead } = useNotifications();
  const { items, hasMore, status, loadMore, loadNewest } = usePagedList({
    // Every new first page starts the list again, so opening the page once more brings
    // the newest one.
    listKey: firstPage,
    query,
    firstPage,
    loadPage: getNotificationPage,
    markLoaded: keep,
    applyLaterChanges: keep,
  });

  // The bell has loaded again, so this list may have changed as well.
  const refresh = useEffectEvent(loadNewest);
  useEffect(() => {
    if (version > 0) refresh();
  }, [version]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 font-sans">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-mv-text tracking-tight">
            Notifications
          </h1>
          {unreadCount > 0 && (
            <p className="text-xs text-mv-dim mt-0.5">{unreadCount} unread</p>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="text-xs font-semibold text-mv-accent hover:text-mv-text border border-mv-border hover:border-mv-primary px-3 py-1.5 rounded-xl transition-colors"
          >
            Mark all read
          </button>
        )}
      </div>

      <Tabs show={query.show} unreadCount={unreadCount} />

      {/* Notification list */}
      {(items.length > 0 || !hasMore) && (
        <div className="bg-mv-surface border border-mv-border rounded-2xl overflow-hidden divide-y divide-mv-border">
          {items.length === 0 ? (
            <EmptyState show={query.show} />
          ) : (
            items.map((notification) => (
              <NotificationRow key={notification.id} notification={notification} />
            ))
          )}
        </div>
      )}

      {(items.length > 0 || hasMore) && (
        <LoadMore
          status={status}
          hasMore={hasMore}
          onLoadMore={loadMore}
          itemName="notifications"
        />
      )}
    </div>
  );
}
