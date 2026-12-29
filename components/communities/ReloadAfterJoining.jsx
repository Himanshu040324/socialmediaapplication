"use client";

import { startTransition, useEffect, useEffectEvent } from "react";
import { isOutdated } from "@/lib/membershipChanges";
import { useReloadPage } from "@/lib/useReloadPage";

// Put this on a page that depends on which communities the user has joined. When the
// Back button returns to it after they joined or left one, it is loaded again.
// `pageData` is any object or array that the server sent with the page.
export default function ReloadAfterJoining({ pageData }) {
  const reloadPage = useEffectEvent(useReloadPage());

  useEffect(() => {
    if (isOutdated(pageData)) startTransition(() => reloadPage());
  }, [pageData]);

  return null;
}
