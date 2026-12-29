// The viewer's own vote in a list of votes: 1, -1, or 0 when they haven't voted.
export function getUserVote(votes, userId) {
  return votes?.find((vote) => vote.user_id === userId)?.value ?? 0;
}
