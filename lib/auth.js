import { cache } from "react";
import { redirect } from "next/navigation";
import { BANNED_PATH } from "@/lib/homePath";
import { createClient } from "@/utils/supabase/server";

// The signed-in user and their profile. cache() lets a layout and its page share
// one lookup per request.
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { user: null, profile: null };

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("username, avatar_url, role, is_banned")
    .eq("id", user.id)
    .maybeSingle();

  // Carrying on without the profile would skip the ban check.
  if (error) throw new Error(`Could not load your profile: ${error.message}`);

  return { user, profile };
});

// For pages and server actions that need a signed-in user. Call it in every page,
// not only in the layout: Next.js can render a page without running its layout again.
export async function requireUser() {
  const { user, profile } = await getCurrentUser();

  if (!user) redirect("/login");
  if (profile?.is_banned) redirect(BANNED_PATH);

  return user;
}
