"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import Toast from "@/components/Toast";
import CopyLinkDialog from "@/components/posts/CopyLinkDialog";
import { shareLink } from "@/lib/shareLink";

// Shares the link to a post. Leave it out for a deleted or removed post, because the link
// wouldn't show anything to other people.
export default function ShareButton({ post }) {
  const [result, setResult] = useState(null);
  const [url, setUrl] = useState("");

  async function handleClick(event) {
    // The second click of a double click.
    if (event.detail > 1) return;

    const link = `${window.location.origin}/post/${post.id}`;
    setUrl(link);
    setResult(null);
    setResult(await shareLink({ title: post.title, url: link }));
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={`Share post: ${post.title}`}
        className="-m-1.5 flex items-center gap-1 rounded-lg p-1.5 text-xs font-medium text-mv-muted transition-colors hover:text-mv-accent"
      >
        <Share2 size={13} aria-hidden="true" />
        Share
      </button>

      {url && (
        <>
          {/* There before its text is, because screen readers only read out changes. */}
          <div role="status">
            <Toast
              message={result === "copied" ? "Link copied" : ""}
              onDismiss={() => setResult(null)}
              className="border-mv-border text-mv-text"
            />
          </div>
          <CopyLinkDialog
            url={url}
            open={result === "failed"}
            onClose={() => setResult(null)}
          />
        </>
      )}
    </>
  );
}
