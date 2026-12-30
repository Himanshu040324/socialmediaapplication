"use client";

import { useState, useTransition } from "react";
import { banUser, unbanUser } from "@/actions/moderationActions";
import BanReasonForm from "@/components/bans/BanReasonForm";
import ManagerPanel from "@/components/ManagerPanel";
import ContentLink from "@/components/navigation/ContentLink";
import { callAction } from "@/lib/callAction";

const CONNECTION_ERROR = "Could not save this. Check your connection and try again.";

const ROW_BUTTON =
  "h-7 px-2.5 text-xs font-medium rounded-lg border border-mv-border text-mv-dim hover:text-mv-text hover:border-mv-primary transition-colors disabled:opacity-40";

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function BannedUserRow({ ban, communityId }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const name = ban.username ? `u/${ban.username}` : "This person";

  // Banning someone again replaces the reason.
  async function saveReason(reason) {
    const result = await callAction(
      () => banUser(ban.userId, communityId, reason),
      CONNECTION_ERROR,
    );
    if (!result.error) setEditing(false);
    return result;
  }

  function handleUnban() {
    setError("");
    startTransition(async () => {
      const result = await callAction(
        () => unbanUser(ban.userId, communityId),
        CONNECTION_ERROR,
      );
      if (result.error) setError(result.error);
    });
  }

  return (
    <li className="rounded-xl border border-mv-border bg-mv-surface-2">
      {editing ? (
        <BanReasonForm
          initialReason={ban.reason ?? ""}
          submitLabel="Save reason"
          onSubmit={saveReason}
          onCancel={() => setEditing(false)}
        >
          Why is <span className="font-semibold text-mv-text">{name}</span> banned?
        </BanReasonForm>
      ) : (
        <div className="flex items-center justify-between gap-3 flex-wrap px-3 py-2.5">
          <div className="min-w-0">
            {ban.username ? (
              <ContentLink
                href={`/u/${ban.username}`}
                className="text-xs font-semibold text-mv-accent hover:text-mv-text transition-colors"
              >
                {name}
              </ContentLink>
            ) : (
              <span className="text-xs font-semibold text-mv-text">{name}</span>
            )}
            <span className="text-xs text-mv-dim"> · {formatDate(ban.bannedAt)}</span>
            <p className="text-xs text-mv-muted break-words">
              {ban.reason ?? "No reason given"}
            </p>
            {error && <p className="text-xs text-red-400">{error}</p>}
          </div>
          <div className="flex gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setEditing(true)}
              disabled={isPending}
              className={ROW_BUTTON}
            >
              Edit reason
            </button>
            <button
              type="button"
              onClick={handleUnban}
              disabled={isPending}
              className={ROW_BUTTON}
            >
              {isPending ? "…" : "Unban"}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}

// The moderators' list of people banned from the community. The server actions
// reload the page's data, so `bans` is always up to date.
export default function BannedUsersManager({ communityId, bans }) {
  return (
    <ManagerPanel
      label={`Banned Users (${bans.length})`}
      title="Banned from this community"
      icon={
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="5.5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M3 3l8 8" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      }
    >
      {bans.length === 0 ? (
        <p className="text-xs text-mv-dim">
          Nobody is banned. You can ban someone from the menu on their post or comment.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {bans.map((ban) => (
            <BannedUserRow key={ban.id} ban={ban} communityId={communityId} />
          ))}
        </ul>
      )}
    </ManagerPanel>
  );
}
