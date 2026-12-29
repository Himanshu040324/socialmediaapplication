import { createClient } from "@/utils/supabase/server";
import { redirect, notFound } from "next/navigation";
import { getKarma } from "@/lib/karma";
import ProfilePage from "@/components/ProfilePage";

export default async function PublicProfilePage({ params }) {
  const { username } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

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

  // Posts, without the ones moderators removed
  const { data: posts, error: postsError } = await supabase
    .from("posts")
    .select(
      `
    id, title, body, image_url, link_url, type, created_at,
    score,
    communities(id, name),
    votes(user_id, value),
    comments(id)
  `,
    )
    .eq("author_id", profile.id)
    .eq("is_removed", false)
    .order("created_at", { ascending: false });

  if (postsError)
    throw new Error(`Could not load the posts: ${postsError.message}`);

  const enrichedPosts = (posts ?? []).map((p) => ({
    ...p,
    score: p.score ?? 0,
    userVote: p.votes?.find((v) => v.user_id === user.id)?.value ?? 0,
    commentCount: p.comments?.length ?? 0,
  }));

  const isOwner = user.id === profile.id;

  return (
    <ProfilePage
      profile={profile}
      karma={karma}
      posts={enrichedPosts}
      isOwner={isOwner}
      userId={user.id}
    />
  );
}
