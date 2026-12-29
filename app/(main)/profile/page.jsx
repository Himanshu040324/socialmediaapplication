import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { getKarma } from "@/lib/karma";
import { getProfilePosts } from "@/lib/profilePosts";
import ProfilePage from "@/components/ProfilePage";
import { requireUser } from "@/lib/auth";

export default async function OwnProfilePage() {
  const supabase = await createClient();

  const user = await requireUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, avatar_url, banner_url, bio, created_at")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  const karma = await getKarma(supabase, user.id);

  const posts = await getProfilePosts(supabase, {
    authorId: user.id,
    viewerId: user.id,
    includeRemoved: true,
  });

  return (
    <ProfilePage
      profile={profile}
      karma={karma}
      posts={posts}
      isOwner={true}
    />
  );
}
