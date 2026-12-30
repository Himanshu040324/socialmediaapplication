import { getRateLimitError } from "@/lib/rateLimits";

// The code of an error from the database when its rules refuse a change.
const REFUSED_CODE = "42501";
const REFUSED_ERROR = "You're not allowed to do this. Reload the page to see what has changed.";
const SAVE_ERROR = "Could not save the change. Please try again.";

// The message for an error of the database. Its own text is for developers, so that goes to
// the server's log. `task` completes the sentence "Could not ..." there. Handle errors that
// mean something special for the task before calling this.
export function getDatabaseError(error, task) {
  const limitError = getRateLimitError(error);
  if (limitError) return limitError;

  console.error(`Could not ${task}:`, error.message);
  return error.code === REFUSED_CODE ? REFUSED_ERROR : SAVE_ERROR;
}
