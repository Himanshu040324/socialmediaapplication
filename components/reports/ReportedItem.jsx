"use client";

import { useState, useTransition } from "react";
import { closeReports } from "@/actions/reportActions";
import ContentLink from "@/components/navigation/ContentLink";
import ReportedContent from "@/components/reports/ReportedContent";
import { callAction } from "@/lib/callAction";

const CONNECTION_ERROR =
  "Could not close the reports. Check your connection and try again.";

const BUTTON =
  "h-7 px-3 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-40";
const BUTTON_STYLES = {
  neutral: "border-mv-border text-mv-muted hover:text-mv-text hover:border-mv-primary",
  danger: "border-red-500/30 bg-red-500/20 text-red-400 hover:bg-red-500/30",
};

const TYPE_LABELS = { post: "Post", comment: "Comment" };

const STATE_NOTES = {
  removed: "This has already been removed.",
  deleted: "This has been deleted. Below is the copy saved with the report.",
};

function CloseButton({ variant, onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`${BUTTON} ${BUTTON_STYLES[variant]}`}
    >
      {children}
    </button>
  );
}

// One reported post or comment, with the reports on it and what to do about them.
export default function ReportedItem({ item, onRemoved }) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const isLive = item.state === "live";

  function handleClose(remove) {
    setError("");
    startTransition(async () => {
      const result = await callAction(
        () => closeReports({ type: item.type, id: item.id }, { remove }),
        CONNECTION_ERROR,
      );
      if (result.error) setError(result.error);
      else if (remove) onRemoved?.(item.id, true);
    });
  }

  return (
    <li className="flex flex-col gap-2 rounded-xl border border-mv-border bg-mv-surface-2 p-3 text-left">
      <div className="flex items-center gap-x-2 gap-y-1 flex-wrap text-xs text-mv-muted">
        <span className="font-semibold text-mv-text">
          {item.reportCount} {item.reportCount === 1 ? "report" : "reports"}
        </span>
        {item.reasons.map(({ value, label, count }) => (
          <span
            key={value}
            className="rounded border border-mv-border bg-mv-surface px-1.5 py-0.5"
          >
            {label}
            {item.reasons.length > 1 && ` ${count}`}
          </span>
        ))}
      </div>

      <p className="text-xs text-mv-muted">
        {TYPE_LABELS[item.type]} by u/{item.authorName ?? "deleted"} in c/
        {item.communityName}
        {isLive && (
          <>
            {" · "}
            <ContentLink
              href={`/post/${item.postId}`}
              className="font-medium text-mv-accent hover:text-mv-text transition-colors"
            >
              Open post
            </ContentLink>
          </>
        )}
      </p>
      {!isLive && <p className="text-xs text-mv-muted">{STATE_NOTES[item.state]}</p>}

      <ReportedContent
        title={item.title}
        html={item.html}
        text={item.text}
        imageUrl={item.imageUrl}
        linkUrl={item.linkUrl}
      />

      {item.notes.length > 0 && (
        <div className="text-xs text-mv-muted">
          <p className="font-semibold text-mv-text">Notes from reporters</p>
          <ul className="list-disc pl-4 break-words">
            {item.notes.map((note, index) => (
              <li key={index}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs text-red-400">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-2">
        {isLive ? (
          <>
            <CloseButton
              variant="neutral"
              onClick={() => handleClose(false)}
              disabled={isPending}
            >
              Dismiss
            </CloseButton>
            <CloseButton
              variant="danger"
              onClick={() => handleClose(true)}
              disabled={isPending}
            >
              Remove {item.type}
            </CloseButton>
          </>
        ) : (
          <CloseButton
            variant="neutral"
            onClick={() => handleClose(true)}
            disabled={isPending}
          >
            Close reports
          </CloseButton>
        )}
      </div>
    </li>
  );
}
