"use client";

import { useEffect, useEffectEvent } from "react";

const VISIBLE_MS = 5000;

// A short message at the bottom of the screen that goes away by itself.
export default function ErrorToast({ message, onDismiss }) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => dismiss(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <div
      role="alert"
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100%-2rem)] px-4 py-2.5 rounded-xl border border-red-500/30 bg-mv-surface text-sm font-medium text-red-400 shadow-lg"
    >
      {message}
    </div>
  );
}
