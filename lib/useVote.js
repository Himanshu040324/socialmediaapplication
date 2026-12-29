"use client";

import { useState, useTransition } from "react";
import { castVote } from "@/actions/voteActions";
import { callAction } from "@/lib/callAction";
import { rememberVote } from "@/lib/postChanges";

const CONNECTION_ERROR =
  "Could not save your vote. Check your connection and try again.";

// The score and the user's own vote for one post or comment. A vote shows at once
// and is undone with a message when it can't be saved.
export function useVote({ target, initialScore, initialVote }) {
  const [score, setScore] = useState(initialScore);
  const [userVote, setUserVote] = useState(initialVote);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function showVote(from, to) {
    setScore((current) => current - from + to);
    setUserVote(to);
  }

  // Voting the same way twice takes the vote back.
  function vote(value) {
    const previous = userVote;
    const next = previous === value ? 0 : value;

    setError("");
    showVote(previous, next);

    startTransition(async () => {
      const result = await callAction(
        () => castVote(target, next),
        CONNECTION_ERROR,
      );
      if (result.error) {
        showVote(next, previous);
        setError(result.error);
      } else if (target.type === "post") {
        rememberVote(target.id, next);
      }
    });
  }

  return { score, userVote, isPending, vote, error, clearError: () => setError("") };
}
