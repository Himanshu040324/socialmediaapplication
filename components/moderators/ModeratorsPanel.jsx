"use client";

import { useEffect, useRef } from "react";
import ManagerPanel from "@/components/ManagerPanel";
import AddModeratorForm from "@/components/moderators/AddModeratorForm";
import ModeratorRow from "@/components/moderators/ModeratorRow";

// Removing someone also removes the button that had the focus. This gives the focus to the
// list, so keyboard users keep their place.
function useFocusAfterRemoving(listRef, count) {
  const lastCount = useRef(count);

  useEffect(() => {
    const hasFewer = count < lastCount.current;
    lastCount.current = count;
    if (hasFewer && document.activeElement === document.body) listRef.current?.focus();
  }, [listRef, count]);
}

// Everyone can see who moderates a community. `canManage` is for its creator and for
// admins, who choose the moderators.
export default function ModeratorsPanel({ communityId, moderators, viewerId, canManage }) {
  const listRef = useRef(null);
  useFocusAfterRemoving(listRef, moderators.length);

  return (
    <ManagerPanel
      label={`Moderators (${moderators.length})`}
      title="Who moderates this community"
      icon={
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
          <path
            d="M7 1.5L2 4v3.5C2 10.54 4.24 13 7 13s5-2.46 5-5.5V4L7 1.5z"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      }
    >
      <div ref={listRef} tabIndex={-1} className="outline-none">
        {moderators.length === 0 ? (
          <p className="text-xs text-mv-muted">
            Nobody at the moment. The admins of sma look after this community.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {moderators.map((moderator) => (
              <ModeratorRow
                key={moderator.userId}
                moderator={moderator}
                communityId={communityId}
                isViewer={moderator.userId === viewerId}
                canRemove={canManage}
              />
            ))}
          </ul>
        )}
      </div>
      {canManage && <AddModeratorForm communityId={communityId} />}
    </ManagerPanel>
  );
}
