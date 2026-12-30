"use client";

import ErrorMessage from "@/components/status/ErrorMessage";
import StatusFrame from "@/components/status/StatusFrame";

// For the pages without the app's frame, and for when that frame itself fails.
export default function ErrorPage({ error, retry }) {
  return (
    <StatusFrame>
      <ErrorMessage error={error} retry={retry} backHref="/" backText="Go to the start page" />
    </StatusFrame>
  );
}
