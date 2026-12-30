"use client";

import { useLinkStatus } from "next/link";
import Spinner from "@/components/Spinner";

// Turns while the page of the link around it is loading. It fades in after a moment, so that
// it doesn't flash when that is quick. Its place is always there, or the link would move.
export default function LinkProgress() {
  const { pending } = useLinkStatus();

  return (
    <span aria-hidden="true" className="ml-auto size-3 shrink-0 text-mv-dim">
      {pending && (
        <span className="block animate-in fade-in delay-200 fill-mode-backwards">
          <Spinner size={12} />
        </span>
      )}
    </span>
  );
}
