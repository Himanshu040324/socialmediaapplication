// Whether the signed-in user has a password. Accounts made with Google or GitHub
// start without one. Returns null when it couldn't be checked.
export async function hasPassword(supabase) {
  const { data, error } = await supabase.rpc("has_password");
  if (error) {
    console.error("Could not check whether there is a password:", error.message);
    return null;
  }
  return data;
}

function getPasswordCheckError(error) {
  if (error.code === "invalid_credentials") return "That isn't your current password.";
  if (error.code === "over_request_rate_limit") {
    return "Too many tries. Please wait a few minutes and try again.";
  }
  console.error("Could not check the current password:", error.message);
  return "Could not check your current password. Please try again.";
}

// Makes sure that it is really the owner who is using the account, and not someone at
// an open computer. Supabase has no separate check, so this signs in again, which gives
// this browser a new session. Returns the message to show, or null when it's right.
export async function checkCurrentPassword(supabase, user, password) {
  const { error } = await supabase.auth.signInWithPassword({
    email: user.email,
    password,
  });
  return error ? getPasswordCheckError(error) : null;
}
