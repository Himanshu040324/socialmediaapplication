import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import { getKarma } from "@/lib/karma";
import { getProfilePosts } from "@/lib/profilePosts";
import ProfilePage from "@/components/ProfilePage";
import { requireUser } from "@/lib/auth";

export default async function PublicProfilePage({ params }) {
  const { username } = await params;
  const supabase = await createClient();

  const user = await requireUser();

  // Fetch the profile being viewed. The name comes from the address, where
  // "Jane Doe" is written as "Jane%20Doe".
  const { data: profile, error: profileError } = await supabase
    .from("public_profiles")
    .select("id, username, avatar_url, banner_url, bio, created_at")
    .eq("username", decodeURIComponent(username))
    .maybeSingle();

  if (profileError)
    throw new Error(`Could not load the profile: ${profileError.message}`);
  if (!profile) notFound();

  const karma = await getKarma(supabase, profile.id);

  const posts = await getProfilePosts(supabase, {
    authorId: profile.id,
    viewerId: user.id,
  });

  const isOwner = user.id === profile.id;

  return (
    <ProfilePage
      profile={profile}
      karma={karma}
      posts={posts}
      isOwner={isOwner}
    />
  );
}
