"use client";

import { useEffect, useEffectEvent } from "react";
import { cn } from "@/lib/utils";

const VISIBLE_MS = 5000;

// A short message at the bottom of the screen that goes away by itself.
export default function Toast({ message, onDismiss, role, className }) {
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => dismiss(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;

  return (
    <div
      role={role}
      className={cn(
        "fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-max max-w-[calc(100%-2rem)] px-4 py-2.5 rounded-xl border bg-mv-surface text-sm font-medium shadow-lg",
        className,
      )}
    >
      {message}
    </div>
  );
}
