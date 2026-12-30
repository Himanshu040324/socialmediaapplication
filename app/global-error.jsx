"use client";

import "./globals.css";
import ErrorMessage from "@/components/status/ErrorMessage";
import StatusFrame from "@/components/status/StatusFrame";

// For when the root layout fails. It takes the place of that layout.
export default function GlobalErrorPage({ error, retry }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-mv-bg">
        <StatusFrame>
          <ErrorMessage error={error} retry={retry} backHref="/" backText="Go to the start page" />
        </StatusFrame>
      </body>
    </html>
  );
}
