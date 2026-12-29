"use client";

import dynamic from "next/dynamic";

// The editor is large and only works in the browser, so it loads when it is shown.
const LazyRichTextEditor = dynamic(() => import("@/components/RichTextEditor"), {
  ssr: false,
  loading: () => (
    <div className="border border-mv-border rounded-xl h-48 bg-mv-surface-2 animate-pulse" />
  ),
});

export default LazyRichTextEditor;
