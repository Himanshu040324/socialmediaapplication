import { createClient } from "@/utils/supabase/server";
import { getKarma } from "@/lib/karma";
import { isPersonBlocked } from "@/lib/blocks";
import { getFirstFeedPage, getPostCount } from "@/lib/feed";
import { openProfile } from "@/lib/openPages";
import { getUserTitle } from "@/lib/pageTitle";
import ProfilePage from "@/components/ProfilePage";
import { requireUser } from "@/lib/auth";

export async function generateMetadata({ params }) {
  const profile = await openProfile((await params).username);
  return { title: getUserTitle(`u/${profile.username}`) };
}

export default async function PublicProfilePage({ params }) {
  const { username } = await params;
  const supabase = await createClient();

  const user = await requireUser();

  const profile = await openProfile(username);
  const query = { viewerId: user.id, authorId: profile.id, sort: "new" };

  const [karma, firstPage, postCount, isBlocked] = await Promise.all([
    getKarma(supabase, profile.id),
    getFirstFeedPage(supabase, query),
    getPostCount(supabase, query),
    isPersonBlocked(supabase, { viewerId: user.id, personId: profile.id }),
  ]);

  const isOwner = user.id === profile.id;

  return (
    <ProfilePage
      profile={profile}
      karma={karma}
      query={query}
      firstPage={firstPage}
      // It would only count the posts that the viewer can still see.
      postCount={isBlocked ? null : postCount}
      isOwner={isOwner}
      isBlocked={isBlocked}
    />
  );
}
