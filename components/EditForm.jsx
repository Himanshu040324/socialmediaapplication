"use client";

import { useLeaveWarning } from "@/lib/useLeaveWarning";
import { useSaveChange } from "@/lib/useSaveChange";
import { useUnsavedText } from "@/lib/useUnsavedText";

const CONNECTION_ERROR =
  "Could not save your changes. Check your connection and try again.";

// Changes a text that was saved before. The field for it goes in `children`, and
// `value` is what it holds now. What was typed stays when it can't be saved.
export default function EditForm({
  value,
  savedValue,
  getError,
  onSave,
  onSaved,
  onClose,
  children,
}) {
  const { save, isPending, error, setError } = useSaveChange(CONNECTION_ERROR);
  // Once it is on its way, the server saves it even when the page is gone.
  const isUnsaved = value !== savedValue && !isPending;

  useUnsavedText(isUnsaved);
  useLeaveWarning(isUnsaved);

  function handleSubmit(e) {
    e.preventDefault();

    // Nothing changed, so it shouldn't be marked as edited.
    if (value === savedValue) {
      onClose();
      return;
    }

    const valueError = getError(value);
    setError(valueError ?? "");
    if (valueError) return;

    save(
      () => onSave(value),
      () => {
        onSaved?.(value);
        onClose();
      },
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      {children}

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={isPending}
          className="h-9 px-4 text-sm font-medium rounded-xl text-mv-muted hover:text-mv-text transition-colors disabled:opacity-40"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="h-9 px-4 text-sm font-semibold rounded-xl bg-mv-primary text-mv-text hover:opacity-90 transition-opacity disabled:opacity-40"
        >
          {isPending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
