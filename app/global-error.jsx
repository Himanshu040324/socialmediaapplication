"use client";

import "./globals.css";
import ErrorMessage from "@/components/status/ErrorMessage";
import StatusFrame from "@/components/status/StatusFrame";
import { syne } from "@/lib/fonts";

// For when the root layout fails. It takes the place of that layout.
export default function GlobalErrorPage({ error, retry }) {
  return (
    <html lang="en" className={`${syne.variable} h-full antialiased`}>
      <body className="min-h-full bg-mv-bg">
        <StatusFrame>
          <ErrorMessage error={error} retry={retry} backHref="/" backText="Go to the start page" />
        </StatusFrame>
      </body>
    </html>
  );
}
