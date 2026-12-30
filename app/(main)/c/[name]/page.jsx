import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import CommunityPage from "@/components/CommunityPage";
import { getAdminAccess } from "@/lib/adminAuth";
import { requireUser } from "@/lib/auth";
import { getBannedUsers, getCommunityBan } from "@/lib/communityBans";
import { getFirstFeedPage, getPostCount } from "@/lib/feed";
import { parseFeedView } from "@/lib/feedView";
import { isCommunityMember } from "@/lib/memberships";
import { getModerators, isModerator } from "@/lib/moderators";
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
  const [isMod, { isAdmin }] = await Promise.all([
    isModerator(supabase, community.id),
    getAdminAccess(),
  ]);

  // Only moderators see removed posts.
  const visiblePosts = {
    communityId: community.id,
    includeRemoved: isMod,
  };
  const query = { ...visiblePosts, viewerId: user.id, sort, flairId: flair };

  const [
    moderators,
    ban,
    bans,
    reports,
    { count: memberCount },
    isMember,
    { data: flairs },
    firstPage,
    postCount,
  ] = await Promise.all([
    getModerators(supabase, community),

    // A banned person can still read the community. Its moderators aren't banned.
    isMod ? null : getCommunityBan(supabase, community.id, user.id),
    isMod ? getBannedUsers(supabase, community.id) : [],
    isMod ? getOpenReports(supabase, community.id) : null,

    supabase
      .from("community_members")
      .select("*", { count: "exact", head: true })
      .eq("community_id", community.id),

    isCommunityMember(supabase, { communityId: community.id, userId: user.id }),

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
      membership={{ isMember, memberCount: memberCount ?? 0 }}
      viewerId={user.id}
      isCreator={isCreator}
      isMod={isMod}
      moderators={moderators}
      canManageModerators={isCreator || isAdmin}
      view={{ sort, flair }}
      query={query}
      firstPage={firstPage}
      postCount={postCount}
      flairs={flairs ?? []}
      ban={ban}
      bans={bans}
      reports={reports}
    />
  );
}
