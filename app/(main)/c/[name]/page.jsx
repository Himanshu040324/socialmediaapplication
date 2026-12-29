import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import CommunityPage from "@/components/CommunityPage";
import { requireUser } from "@/lib/auth";
import { getBannedUsers, getCommunityBan } from "@/lib/communityBans";
import { getFirstFeedPage, getPostCount } from "@/lib/feed";
import { parseFeedView } from "@/lib/feedView";
import { getOpenReports } from "@/lib/reports";

export default async function CommunityPageRoute({ params, searchParams }) {
  const { name } = await params;
  const { sort, flair } = parseFeedView(await searchParams);
  const supabase = await createClient();

  const user = await requireUser();

  const { data: community } = await supabase
    .from("communities")
    .select(
      `
      id, name, description, banner_url, avatar_url, created_at,
      created_by,
      profiles:public_profiles!communities_created_by_fkey(username)
    `,
    )
    .eq("name", name)
    .single();

  if (!community) notFound();

  const isCreator = user.id === community.created_by;

  // Only the creator sees removed posts.
  const visiblePosts = {
    communityId: community.id,
    includeRemoved: isCreator,
  };
  const query = { ...visiblePosts, viewerId: user.id, sort, flairId: flair };

  const [
    ban,
    bans,
    reports,
    { count: memberCount },
    { data: membership },
    { data: flairs },
    firstPage,
    postCount,
  ] = await Promise.all([
    // A banned person can still read the community. Its creator can't be banned.
    isCreator ? null : getCommunityBan(supabase, community.id, user.id),
    isCreator ? getBannedUsers(supabase, community.id) : [],
    isCreator ? getOpenReports(supabase, community.id) : null,

    supabase
      .from("community_members")
      .select("*", { count: "exact", head: true })
      .eq("community_id", community.id),

    supabase
      .from("community_members")
      .select("user_id")
      .eq("community_id", community.id)
      .eq("user_id", user.id)
      .maybeSingle(),

    supabase
      .from("flairs")
      .select("id, name, color, created_at")
      .eq("community_id", community.id)
      .order("created_at", { ascending: true }),

    getFirstFeedPage(supabase, query),
    getPostCount(supabase, visiblePosts),
  ]);

  return (
    <CommunityPage
      community={community}
      memberCount={memberCount ?? 0}
      isMember={!!membership}
      isCreator={isCreator}
      view={{ sort, flair }}
      query={query}
      firstPage={firstPage}
      postCount={postCount}
      flairs={flairs ?? []}
      userId={user.id}
      ban={ban}
      bans={bans}
      reports={reports}
    />
  );
}
