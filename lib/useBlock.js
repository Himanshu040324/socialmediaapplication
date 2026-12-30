"use client";

import { useState, useTransition } from "react";
import { blockPerson, unblockPerson } from "@/actions/blockActions";
import { callAction } from "@/lib/callAction";
import { tellEveryTab } from "@/lib/liveNotifications";
import { rememberBlock } from "@/lib/postChanges";

const CONNECTION_ERROR =
  "Could not save the change. Check your connection and try again.";

// Blocks and unblocks people. `onSaved` is optional and runs when it worked, together with
// the change of the page. So a dialog stays open until the page shows the change.
export function useBlock() {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function save(action, personId, isBlocked, onSaved) {
    if (isPending) return;
    setError("");

    startTransition(async () => {
      const result = await callAction(() => action(personId), CONNECTION_ERROR);
      if (result.error) {
        setError(result.error);
        return;
      }

      // The bell shows other notifications now.
      tellEveryTab();
      startTransition(() => {
        rememberBlock(personId, isBlocked);
        onSaved?.();
      });
    });
  }

  return {
    block: (personId, onSaved) => save(blockPerson, personId, true, onSaved),
    unblock: (personId, onSaved) => save(unblockPerson, personId, false, onSaved),
    isPending,
    error,
    clearError: () => setError(""),
  };
}
