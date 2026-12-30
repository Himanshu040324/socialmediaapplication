"use client";

import { useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useSaveChange } from "@/lib/useSaveChange";

// A button that asks whether the user is sure before it does something that they can't
// undo. `label` is its text, and `confirmLabel` and `pendingLabel` are for the button in
// the dialog. `onConfirm` returns the result of a server action. Afterwards the page is
// loaded again, and `onConfirmed` is called.
export default function ConfirmButton({
  label,
  title,
  description,
  confirmLabel = label,
  pendingLabel,
  connectionError,
  onConfirm,
  onConfirmed,
  className,
}) {
  const [open, setOpen] = useState(false);
  const { save, isPending, error, setError } = useSaveChange(connectionError);

  function handleOpenChange(nextOpen) {
    if (isPending) return;
    setError("");
    setOpen(nextOpen);
  }

  function handleConfirm() {
    save(onConfirm, () => {
      onConfirmed?.();
      setOpen(false);
    });
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Trigger className={className}>{label}</AlertDialog.Trigger>

      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <AlertDialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-mv-border bg-mv-surface p-5 font-sans shadow-2xl outline-none">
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
              onClick={handleConfirm}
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
