import { removeModerator, stepDown } from "@/actions/moderatorActions";
import ConfirmButton from "@/components/ConfirmButton";
import ContentLink from "@/components/navigation/ContentLink";

const BUTTON =
  "h-7 shrink-0 rounded-lg border border-mv-border px-2.5 text-xs font-medium text-mv-dim transition-colors hover:border-red-400/40 hover:text-red-400";

function formatDate(date) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function StepDownButton({ communityId }) {
  return (
    <ConfirmButton
      label="Step down"
      title="Stop being a moderator?"
      description="You stay a member. Only the creator of the community or an admin of sma can make you a moderator again."
      pendingLabel="Stepping down…"
      connectionError="Could not save this. Check your connection and try again."
      onConfirm={() => stepDown(communityId)}
      className={BUTTON}
    />
  );
}

function RemoveButton({ communityId, userId, name }) {
  return (
    <ConfirmButton
      label="Remove"
      title={`Remove ${name} as a moderator?`}
      description="They stay a member of the community. What they did as a moderator stays as it is."
      pendingLabel="Removing…"
      connectionError="Could not remove this moderator. Check your connection and try again."
      onConfirm={() => removeModerator(communityId, userId)}
      className={BUTTON}
    />
  );
}

// One person in the list of moderators. `canRemove` is for those who choose moderators.
export default function ModeratorRow({ moderator, communityId, isViewer, canRemove }) {
  const { userId, username, isCreator, since } = moderator;
  const name = username ? `u/${username}` : "u/deleted";

  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-mv-border bg-mv-surface-2 px-3 py-2.5">
      <p className="min-w-0 text-xs text-mv-dim wrap-anywhere">
        {username ? (
          <ContentLink
            href={`/u/${username}`}
            className="font-semibold text-mv-accent transition-colors hover:text-mv-text"
          >
            {name}
          </ContentLink>
        ) : (
          <span className="font-semibold text-mv-text">{name}</span>
        )}
        {" · "}
        {isCreator ? "Creator" : `since ${formatDate(since)}`}
      </p>
      {!isCreator && isViewer && <StepDownButton communityId={communityId} />}
      {!isCreator && !isViewer && canRemove && (
        <RemoveButton communityId={communityId} userId={userId} name={name} />
      )}
    </li>
  );
}
