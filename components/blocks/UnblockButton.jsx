"use client";

import ErrorToast from "@/components/ErrorToast";
import { useBlock } from "@/lib/useBlock";
import { cn } from "@/lib/utils";

// Unblocks `person`, who has an `id` and a `name`. `onUnblocked` is optional.
export default function UnblockButton({ person, onUnblocked, className }) {
  const { unblock, isPending, error, clearError } = useBlock();

  // Not `disabled` while saving, or keyboard users would lose their place.
  return (
    <>
      <button
        type="button"
        onClick={() => unblock(person.id, onUnblocked)}
        aria-disabled={isPending}
        aria-label={`Unblock u/${person.name}`}
        className={cn(
          "h-7 shrink-0 rounded-lg border border-mv-border px-2.5 text-xs font-medium text-mv-muted transition-colors hover:border-mv-primary hover:text-mv-text aria-disabled:opacity-50",
          className,
        )}
      >
        {isPending ? "Unblocking…" : "Unblock"}
      </button>
      <ErrorToast message={error} onDismiss={clearError} />
    </>
  );
}
