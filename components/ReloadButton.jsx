"use client";

import { useTransition } from "react";
import { useReloadPage } from "@/lib/useReloadPage";

// Loads the current page again, for when something on it couldn't be loaded.
export default function ReloadButton({ children, className }) {
  const reloadPage = useReloadPage();
  const [isPending, startTransition] = useTransition();

  // Not `disabled` while loading, or keyboard users would lose their place.
  return (
    <button
      type="button"
      onClick={() => startTransition(reloadPage)}
      aria-disabled={isPending}
      className={className}
    >
      {isPending ? "Loading…" : children}
    </button>
  );
}
