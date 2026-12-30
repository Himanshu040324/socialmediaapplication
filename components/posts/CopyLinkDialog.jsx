"use client";

import { useRef } from "react";
import { Dialog } from "@base-ui/react/dialog";

// Shows a link that the browser wouldn't copy, so that people can do it themselves.
export default function CopyLinkDialog({ url, open, onClose }) {
  const inputRef = useRef(null);

  return (
    <Dialog.Root open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Dialog.Popup
          initialFocus={inputRef}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-mv-border bg-mv-surface p-5 font-sans shadow-2xl outline-none"
        >
          <Dialog.Title className="text-sm font-bold text-mv-text">Copy this link</Dialog.Title>
          <Dialog.Description className="mt-1 mb-4 text-xs text-mv-muted">
            Your browser didn&apos;t let us copy it for you.
          </Dialog.Description>

          <input
            ref={inputRef}
            type="text"
            readOnly
            value={url}
            onFocus={(event) => event.target.select()}
            aria-label="Link to the post"
            className="mb-3 h-10 w-full rounded-xl border border-mv-border bg-mv-surface-2 px-3 text-sm text-mv-text outline-none focus:border-mv-primary"
          />
          <Dialog.Close className="h-9 w-full rounded-xl border border-mv-border text-sm font-semibold text-mv-text transition-colors hover:border-mv-primary">
            Close
          </Dialog.Close>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
