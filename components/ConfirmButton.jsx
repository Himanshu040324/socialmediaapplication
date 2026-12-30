"use client";

import { useState } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import ConfirmDialog from "@/components/ConfirmDialog";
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
    <ConfirmDialog
      open={open}
      onOpenChange={handleOpenChange}
      trigger={<AlertDialog.Trigger className={className}>{label}</AlertDialog.Trigger>}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      pendingLabel={pendingLabel}
      isPending={isPending}
      error={error}
      onConfirm={handleConfirm}
    />
  );
}
