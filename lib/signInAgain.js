import { cookies } from "next/headers";

// People without a password prove that it's really them by signing in again with Google
// or GitHub. Both send everyone back to app/auth/callback. This cookie tells that page
// who came from the page for deleting an account, so they can carry on there.
const COOKIE = { name: "signing_in_again", path: "/auth/callback" };
const MAX_AGE_SECONDS = 10 * 60;

const PROVIDER_NAMES = new Map([
  ["google", "Google"],
  ["github", "GitHub"],
]);

// The ones that this person can sign in with.
export function getLinkedProviders(user) {
  return (user.app_metadata.providers ?? [])
    .filter((id) => PROVIDER_NAMES.has(id))
    .map((id) => ({ id, name: PROVIDER_NAMES.get(id) }));
}

export async function startSigningInAgain(userId) {
  (await cookies()).set({
    ...COOKIE,
    value: userId,
    maxAge: MAX_AGE_SECONDS,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // They come back from another website, and "strict" would hide the cookie then.
    sameSite: "lax",
  });
}

// Returns the id of the account that is signing in again, if there is one.
export async function finishSigningInAgain() {
  const cookieStore = await cookies();
  const userId = cookieStore.get(COOKIE.name)?.value;
  if (userId) cookieStore.delete(COOKIE);
  return userId;
}

// The database allows deleting an account for 10 minutes after signing in.
export async function hasSignedInRecently(supabase) {
  const { data, error } = await supabase.rpc("signed_in_recently");
  if (error) console.error("Could not check when they signed in:", error.message);
  return data === true;
}
