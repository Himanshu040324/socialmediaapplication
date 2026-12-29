"use client";

import { useState, useTransition } from "react";
import { reportContent } from "@/actions/reportActions";
import { callAction } from "@/lib/callAction";
import { REPORT_REASONS } from "@/lib/reportReasons";
import { REPORT_NOTE_MAX_LENGTH } from "@/lib/validation";

const CONNECTION_ERROR =
  "Could not send your report. Check your connection and try again.";

// `target` is the post or comment: { type, id }.
export default function ReportForm({ target, onSent, onCancel }) {
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await callAction(
        () => reportContent(target, { reason, note }),
        CONNECTION_ERROR,
      );
      if (result.error) setError(result.error);
      else onSent();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 text-xs font-semibold text-mv-muted">
          What&apos;s wrong with it?
        </legend>
        {REPORT_REASONS.map(({ value, label }) => (
          <label
            key={value}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm text-mv-text cursor-pointer hover:bg-mv-surface-2 transition-colors"
          >
            <input
              type="radio"
              name="reason"
              value={value}
              checked={reason === value}
              onChange={() => setReason(value)}
              className="accent-mv-primary"
            />
            {label}
          </label>
        ))}
      </fieldset>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Anything else they should know? (optional)"
        aria-label="Note (optional)"
        maxLength={REPORT_NOTE_MAX_LENGTH}
        rows={2}
        className="w-full bg-mv-surface-2 border border-mv-border rounded-xl px-3 py-2 text-sm text-mv-text placeholder-mv-dim outline-none focus:border-mv-primary transition-colors resize-none"
      />

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="h-9 px-4 text-sm font-medium rounded-xl text-mv-muted hover:text-mv-text transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isPending || !reason}
          className="h-9 px-4 text-sm font-semibold rounded-xl bg-mv-primary text-mv-text hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isPending ? "Sending…" : "Send report"}
        </button>
      </div>
    </form>
  );
}
