"use client";

import { createContext, useContext } from "react";
import ErrorToast from "@/components/ErrorToast";
import { useNotificationCenter } from "@/lib/useNotificationCenter";

const NotificationsContext = createContext(null);

// What useNotificationCenter returns. The bell and the notifications page share it, so they
// always say the same and use one live connection.
export function useNotifications() {
  return useContext(NotificationsContext);
}

export default function NotificationsProvider({ userId, children }) {
  const notifications = useNotificationCenter(userId);

  return (
    <NotificationsContext value={notifications}>
      {children}
      <ErrorToast message={notifications.error} onDismiss={notifications.clearError} />
    </NotificationsContext>
  );
}
