"use client";

import { useState, useTransition } from "react";
import { BAN_REASON_MAX_LENGTH } from "@/lib/validation";

// Asks for the reason of a ban. `onSubmit` gets the text and returns the result of
// the server action, so an error can be shown here. `children` is the question.
export default function BanReasonForm({
  children,
  initialReason = "",
  submitLabel,
  onSubmit,
  onCancel,
}) {
  const [reason, setReason] = useState(initialReason);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await onSubmit(reason);
      if (result.error) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="p-3 flex flex-col gap-2.5 text-left">
      <p className="text-xs text-mv-muted">{children}</p>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason (optional)"
        aria-label="Reason (optional)"
        maxLength={BAN_REASON_MAX_LENGTH}
        rows={2}
        className="w-full bg-mv-surface-2 border border-mv-border rounded-lg px-2.5 py-2 text-xs text-mv-text placeholder-mv-dim outline-none focus:border-mv-primary transition-colors resize-none font-sans"
      />
      {error && <p className="text-xs text-red-400">{error}</p>}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="flex-1 h-7 text-xs font-semibold rounded-lg bg-orange-500/20 text-orange-400 border border-orange-500/30 hover:bg-orange-500/30 transition-colors disabled:opacity-40"
        >
          {isPending ? "…" : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 h-7 text-xs font-medium rounded-lg text-mv-dim hover:text-mv-muted border border-mv-border hover:bg-mv-surface-2 transition-colors"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
