"use client";

import ConfirmDialog from "@/components/ConfirmDialog";
import { useBlock } from "@/lib/useBlock";

// Asks whether the user is sure before they block `person`, who has an `id` and a `name`.
// `finalFocus` returns the element that gets the focus afterwards.
export default function BlockDialog({ person, onClose, finalFocus }) {
  const { block, isPending, error } = useBlock();

  return (
    <ConfirmDialog
      open
      onOpenChange={() => !isPending && onClose()}
      finalFocus={finalFocus}
      title={`Block u/${person.name}?`}
      description="You won't see their posts and comments any more, and you won't get notifications about what they write. They aren't told, and they can still see and answer what you post. You can unblock them in the settings."
      confirmLabel="Block"
      pendingLabel="Blocking…"
      isPending={isPending}
      error={error}
      onConfirm={() => block(person.id, onClose)}
    />
  );
}
