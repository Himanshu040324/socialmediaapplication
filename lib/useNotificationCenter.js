"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { tellEveryTab, watchNotifications } from "@/lib/liveNotifications";
import { getBellContent, saveAsRead } from "@/lib/notifications";
import { createClient } from "@/utils/supabase/client";

const NOT_LOADED = { newest: [], unreadCount: 0, status: "loading", version: 0 };
const SAVE_ERROR = "Could not mark this as read. Check your connection and try again.";

// The newest notifications of the signed-in user, the number of unread ones, and what the
// user marked as read. It keeps itself up to date.
//
// `status` is "loading", "ready" or "error". `version` changes every time they were loaded,
// so that a longer list knows when to do the same.
export function useNotificationCenter(userId) {
  const [content, setContent] = useState(NOT_LOADED);
  // What was marked as read here: single ones, and all of them until a time.
  const [reads, setReads] = useState({ ids: new Set(), until: "" });
  const [error, setError] = useState("");
  const lastRequest = useRef(0);

  async function load() {
    lastRequest.current += 1;
    const request = lastRequest.current;

    const loaded = await getBellContent(createClient(), userId).catch((error) => ({ error }));
    // Only the last answer counts, or an old one could bring back an old number.
    if (request !== lastRequest.current) return;

    if (loaded.error) {
      console.error(loaded.error.message);
      setContent((current) =>
        current.status === "loading" ? { ...current, status: "error" } : current,
      );
      return;
    }
    setContent(({ version }) => ({ ...loaded, status: "ready", version: version + 1 }));
  }

  const handleChange = useEffectEvent(load);
  useEffect(
    () => watchNotifications(createClient(), userId, () => handleChange()),
    [userId],
  );

  function isRead(notification) {
    return (
      notification.is_read ||
      reads.ids.has(notification.id) ||
      notification.created_at <= reads.until
    );
  }

  // Shows the change at once and takes it back when it can't be saved.
  async function changeReads({ nextReads, unreadCount, saved }) {
    const previousReads = reads;
    setError("");
    setReads(nextReads);
    setContent((current) => ({ ...current, unreadCount }));
    // An answer that is still on its way doesn't know about this change.
    lastRequest.current += 1;

    try {
      await saveAsRead(createClient(), userId, saved);
    } catch (error) {
      console.error(error.message);
      setReads(previousReads);
      setError(SAVE_ERROR);
    }
    tellEveryTab();
  }

  function markRead(notification) {
    if (isRead(notification)) return;
    changeReads({
      nextReads: { ...reads, ids: new Set(reads.ids).add(notification.id) },
      unreadCount: Math.max(content.unreadCount - 1, 0),
      saved: { id: notification.id },
    });
  }

  // Only what the user can know about: one that arrives right now stays unread.
  function markAllRead() {
    const [newest] = content.newest;
    if (!newest) return;
    changeReads({
      nextReads: { ids: new Set(), until: newest.created_at },
      unreadCount: 0,
      saved: { until: newest.created_at },
    });
  }

  return {
    ...content,
    load,
    isRead,
    markRead,
    markAllRead,
    error,
    clearError: () => setError(""),
  };
}
