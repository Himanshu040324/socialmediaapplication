"use client";

import ErrorMessage from "@/components/status/ErrorMessage";
import { useReloadPage } from "@/lib/useReloadPage";

// The error page for when the page failed, but not the layout around it. The `retry` that
// Next.js offers would work too, but Back couldn't return to the same place in a list after
// it (see lib/useReloadPage.js).
export default function PageError({ error, reset }) {
  const reloadPage = useReloadPage();

  function loadAgain() {
    reloadPage();
    reset();
  }

  return (
    <ErrorMessage
      error={error}
      retry={loadAgain}
      backHref="/feed"
      backText="Go to the feed"
    />
  );
}
