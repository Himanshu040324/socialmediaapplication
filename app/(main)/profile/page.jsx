import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";
import { getKarma } from "@/lib/karma";
import { getFirstFeedPage, getPostCount } from "@/lib/feed";
import ProfilePage from "@/components/ProfilePage";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Your profile" };

export default async function OwnProfilePage() {
  const supabase = await createClient();

  const user = await requireUser();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, username, avatar_url, banner_url, bio, created_at")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw new Error(`Could not load your profile: ${error.message}`);
  if (!profile) redirect("/login");

  const query = {
    viewerId: user.id,
    authorId: user.id,
    sort: "new",
    includeRemoved: true,
  };

  const [karma, firstPage, postCount] = await Promise.all([
    getKarma(supabase, user.id),
    getFirstFeedPage(supabase, query),
    getPostCount(supabase, query),
  ]);

  return (
    <ProfilePage
      profile={profile}
      karma={karma}
      query={query}
      firstPage={firstPage}
      postCount={postCount}
      isOwner={true}
    />
  );
}
