"use client";

import ErrorToast from "@/components/ErrorToast";
import VoteArrow from "@/components/votes/VoteArrow";
import { useVote } from "@/lib/useVote";

const LAYOUTS = {
  // The bar on the left of a post
  vertical: {
    wrapper:
      "flex flex-col items-center gap-1 px-3 py-4 bg-mv-surface-2 border-r border-mv-border min-w-11",
    score: "",
    arrowSize: "md",
  },
  // The compact row under a comment
  horizontal: {
    wrapper: "flex items-center gap-0.5",
    score: "min-w-4.5 text-center",
    arrowSize: "sm",
  },
};

function getScoreColor(userVote) {
  if (userVote === 1) return "text-mv-primary";
  if (userVote === -1) return "text-mv-pink";
  return "text-mv-muted";
}

// `type` is "post" or "comment", and `item` the post or comment, with its `score` and the
// user's own vote in `userVote`. `name` tells screen readers which one it is. `readOnly` shows
// the score to people who may not vote.
export default function VoteButtons({
  type,
  item,
  name,
  layout = "vertical",
  readOnly = false,
}) {
  const { score, userVote, isPending, vote, error, clearError } = useVote({ type, item });

  const styles = LAYOUTS[layout];

  return (
    <div className={styles.wrapper}>
      <VoteArrow
        direction="up"
        name={name}
        size={styles.arrowSize}
        isActive={userVote === 1}
        disabled={readOnly || isPending}
        onClick={() => vote(1)}
      />
      <span
        className={`text-xs font-bold tabular-nums ${styles.score} ${getScoreColor(userVote)}`}
      >
        {score}
      </span>
      <VoteArrow
        direction="down"
        name={name}
        size={styles.arrowSize}
        isActive={userVote === -1}
        disabled={readOnly || isPending}
        onClick={() => vote(-1)}
      />
      <ErrorToast message={error} onDismiss={clearError} />
    </div>
  );
}
