"use client";

import { useEffect, useRef, useTransition } from "react";
import { CloudAlert } from "lucide-react";
import StatusMessage, {
  PRIMARY_ACTION,
  SECONDARY_ACTION,
} from "@/components/status/StatusMessage";
import { SITE_NAME } from "@/lib/pageTitle";

// For the error pages. `error` is what went wrong. Users never see it, because it can have
// technical or private details. `retry` loads what failed again. `backHref` and `backText` are
// for the way out.
export default function ErrorMessage({ error, retry, backHref, backText }) {
  const [isPending, startTransition] = useTransition();
  const headingRef = useRef(null);

  // What had the focus is gone. This also makes screen readers say what happened, once more
  // after every new try.
  useEffect(() => headingRef.current.focus(), [error]);

  return (
    <>
      <title>{`Something went wrong | ${SITE_NAME}`}</title>
      <StatusMessage
        icon={CloudAlert}
        title="Something went wrong"
        text="We couldn't load this page. Check your connection and try again. If it keeps happening, come back in a few minutes."
        headingRef={headingRef}
      >
        {/* Not `disabled` while loading, or keyboard users would lose their place. */}
        <button
          type="button"
          onClick={() => startTransition(() => retry())}
          aria-disabled={isPending}
          className={PRIMARY_ACTION}
        >
          {isPending ? "Loading…" : "Try again"}
        </button>
        {/* Not a <Link>: it couldn't leave this page when it leads to the same address. */}
        <a href={backHref} className={SECONDARY_ACTION}>
          {backText}
        </a>
      </StatusMessage>
    </>
  );
}
