import { hasUnsavedText } from "@/lib/useUnsavedText";
import { createClient } from "@/utils/supabase/client";

export const SIGNED_OUT_ERROR =
  "You've been signed out. Sign in again in another tab, then try again here.";

// Whether the user has been signed out since the page was loaded, for example in another
// tab. Ask this when something failed. Without an answer from the server it is false.
export async function isSignedOut() {
  // Without a connection, the check could take half a minute.
  if (!navigator.onLine) return false;

  const { error } = await createClient().auth.getUser();
  // A missing session has the status 400. Other problems, such as too many requests or a
  // lost connection, say nothing about the session.
  return error?.status >= 400 && error.status < 500 && error.status !== 429;
}

// Goes to the login page, where proxy.js sends everyone who is signed out. When that would
// lose something the user has typed, the page stays.
export function openLogin() {
  if (!hasUnsavedText()) window.location.reload();
}
