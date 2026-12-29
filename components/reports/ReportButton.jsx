"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import ReportForm from "@/components/reports/ReportForm";

// Reports a post or comment. `type` is "post" or "comment".
export default function ReportButton({ type, id }) {
  const [open, setOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        disabled={isSent && !open}
        className="flex items-center gap-1 text-xs font-medium text-mv-dim hover:text-mv-accent transition-colors disabled:pointer-events-none"
      >
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
          <path
            d="M2.5 11V1.5h7L8 4l1.5 2.5h-7"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {isSent ? "Reported" : "Report"}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-mv-border bg-mv-surface p-5 font-sans shadow-2xl outline-none">
          <Dialog.Title className="text-sm font-bold text-mv-text">
            {isSent ? "Thanks for reporting" : `Report this ${type}`}
          </Dialog.Title>
          <Dialog.Description className="mt-1 mb-4 text-xs text-mv-muted">
            {isSent
              ? "The moderators will take a look."
              : "The moderators won't see who sent it."}
          </Dialog.Description>

          {isSent ? (
            <Dialog.Close className="h-9 w-full text-sm font-semibold rounded-xl border border-mv-border text-mv-text hover:border-mv-primary transition-colors">
              Close
            </Dialog.Close>
          ) : (
            <ReportForm
              target={{ type, id }}
              onSent={() => setIsSent(true)}
              onCancel={() => setOpen(false)}
            />
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
