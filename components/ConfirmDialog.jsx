"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";

// Asks whether the user is sure before something happens. `confirmLabel` and `pendingLabel`
// are for the button that does it. `trigger` is the AlertDialog.Trigger that opens it. When
// something else does, `finalFocus` returns the element that gets the focus back.
export default function ConfirmDialog({
  open,
  onOpenChange,
  trigger = null,
  finalFocus,
  title,
  description,
  confirmLabel,
  pendingLabel,
  isPending,
  error,
  onConfirm,
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger}

      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <AlertDialog.Popup
          finalFocus={finalFocus}
          className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-mv-border bg-mv-surface p-5 font-sans shadow-2xl outline-none"
        >
          <AlertDialog.Title className="text-sm font-bold text-mv-text wrap-anywhere">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-1 mb-4 text-xs text-mv-muted">
            {description}
          </AlertDialog.Description>

          {error && (
            <p role="alert" className="mb-4 text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <AlertDialog.Close
              disabled={isPending}
              className="h-9 px-4 text-sm font-medium rounded-xl text-mv-muted hover:text-mv-text transition-colors disabled:opacity-40"
            >
              Cancel
            </AlertDialog.Close>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isPending}
              className="h-9 px-4 text-sm font-semibold rounded-xl border border-red-500/30 bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-40"
            >
              {isPending ? pendingLabel : confirmLabel}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
