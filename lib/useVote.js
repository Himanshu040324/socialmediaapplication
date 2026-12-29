"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { castVote } from "@/actions/voteActions";

const CONNECTION_ERROR =
  "Could not save your vote. Check your connection and try again.";

async function saveVote(target, value) {
  try {
    return await castVote(target, value);
  } catch (error) {
    // Being sent to the login page also arrives here as an error.
    unstable_rethrow(error);
    return { error: CONNECTION_ERROR };
  }
}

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
      const result = await saveVote(target, next);
      if (result.error) {
        showVote(next, previous);
        setError(result.error);
      }
    });
  }

  return { score, userVote, isPending, vote, error, clearError: () => setError("") };
}
