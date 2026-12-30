// The code of an error from the database when someone reaches a limit. The limits
// are in supabase/migrations/20261229131002_spam_limits.sql. The ones for bookmarks,
// moderators and blocks are in the migrations that added those.
const RATE_LIMIT_CODE = "PT429";

const ACTIVITIES = new Map([
  ["post", "posting"],
  ["comment", "commenting"],
  ["vote", "voting"],
  ["community", "creating communities"],
  ["report", "reporting"],
  ["bookmark", "saving posts"],
  ["moderator", "adding moderators"],
  ["block", "blocking people"],
]);

function formatWait(seconds) {
  const minutes = Math.ceil(seconds / 60);
  if (minutes >= 60) {
    const hours = Math.ceil(minutes / 60);
    return hours === 1 ? "an hour" : `${hours} hours`;
  }
  return minutes > 1 ? `${minutes} minutes` : "a minute";
}

// The message for an action that was refused because of a limit, or null when the
// error is about something else.
export function getRateLimitError(error) {
  if (error?.code !== RATE_LIMIT_CODE) return null;

  const activity = ACTIVITIES.get(error.details) ?? "doing that";
  return `You're ${activity} too fast, try again in ${formatWait(Number(error.hint))}.`;
}
