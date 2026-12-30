"use client";

import { useState, useTransition } from "react";
import { castVote } from "@/actions/voteActions";
import { callAction } from "@/lib/callAction";
import { bringUpToDate, rememberVote } from "@/lib/postChanges";
import { openLogin } from "@/lib/signedOut";

const CONNECTION_ERROR =
  "Could not save your vote. Check your connection and try again.";

// The score and the user's own vote for one post or comment. `type` is "post" or
// "comment", and `item` the post or comment itself. A vote shows at once and is undone with
// a message when it can't be saved.
export function useVote({ type, item }) {
  const [{ score, userVote }, setVotes] = useState(() => bringUpToDate(item));
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function showVote(from, to) {
    setVotes((current) => ({ score: current.score - from + to, userVote: to }));
  }

  // Voting the same way twice takes the vote back.
  function vote(value) {
    const previous = userVote;
    const next = previous === value ? 0 : value;

    setError("");
    showVote(previous, next);

    startTransition(async () => {
      const result = await callAction(
        () => castVote({ type, id: item.id }, next),
        CONNECTION_ERROR,
      );
      if (result.error) {
        showVote(next, previous);
        setError(result.error);
        if (result.isSignedOut) openLogin();
      } else {
        rememberVote(item.id, next);
      }
    });
  }

  return { score, userVote, isPending, vote, error, clearError: () => setError("") };
}
