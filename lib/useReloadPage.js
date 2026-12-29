"use client";

import { useRouter } from "next/navigation";

// Loads the current page again, for example after saving a change to it. Call it in
// a transition to keep showing the old page until the new one has arrived.
//
// `refresh` would also make Next.js forget every other page, and then the Back
// button couldn't return to the same place in a list (see lib/usePostFeed.js).
export function useReloadPage() {
  const router = useRouter();
  return () => router.replace(window.location.href, { scroll: false });
}
