"use client";

import PageError from "@/components/status/PageError";

export default function AdminErrorPage({ error, reset }) {
  return (
    <main>
      <PageError error={error} reset={reset} />
    </main>
  );
}
