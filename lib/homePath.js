export const BANNED_PATH = "/banned";
export const CHOOSE_USERNAME_PATH = "/choose-username";

// Where people land after signing in: banned accounts only see the ban, accounts
// without a username choose one first, then admins go to the dashboard and others
// to the feed.
export async function getHomePath(supabase, userId) {
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, role, is_banned")
    .eq("id", userId)
    .maybeSingle();

  // They are signed in either way, so fall back to the feed.
  if (error) console.error("Could not look up the user's profile:", error.message);

  if (profile?.is_banned) return BANNED_PATH;
  if (profile && !profile.username) return CHOOSE_USERNAME_PATH;

  return profile?.role === "admin" ? "/admin/dashboard" : "/feed";
}
