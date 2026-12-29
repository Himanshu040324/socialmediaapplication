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

// Pass a `commentId` to vote on a comment, or a `postId` to vote on a post.
// `readOnly` shows the score to people who may not vote.
export default function VoteButtons({
  postId,
  commentId,
  initialScore,
  initialVote,
  layout = "vertical",
  readOnly = false,
}) {
  const target = commentId
    ? { type: "comment", id: commentId }
    : { type: "post", id: postId };

  const { score, userVote, isPending, vote, error, clearError } = useVote({
    target,
    initialScore,
    initialVote,
  });

  const styles = LAYOUTS[layout];

  return (
    <div className={styles.wrapper}>
      <VoteArrow
        direction="up"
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
        size={styles.arrowSize}
        isActive={userVote === -1}
        disabled={readOnly || isPending}
        onClick={() => vote(-1)}
      />
      <ErrorToast message={error} onDismiss={clearError} />
    </div>
  );
}
