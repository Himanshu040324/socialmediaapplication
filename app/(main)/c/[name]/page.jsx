import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import CommunityPage from "@/components/CommunityPage";
import { requireUser } from "@/lib/auth";
import { getBannedUsers, getCommunityBan } from "@/lib/communityBans";
import { getOpenReports } from "@/lib/reports";
import { getUserVote } from "@/lib/votes";

export default async function CommunityPageRoute({ params }) {
  const { name } = await params;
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

  // A banned person can still read the community. Its creator can't be banned.
  const ban = isCreator
    ? null
    : await getCommunityBan(supabase, community.id, user.id);
  const bans = isCreator ? await getBannedUsers(supabase, community.id) : [];
  const reports = isCreator
    ? await getOpenReports(supabase, community.id)
    : null;

  const { count: memberCount } = await supabase
    .from("community_members")
    .select("*", { count: "exact", head: true })
    .eq("community_id", community.id);

  const { data: membership } = await supabase
    .from("community_members")
    .select("user_id")
    .eq("community_id", community.id)
    .eq("user_id", user.id)
    .maybeSingle();

  // Fetch flairs for this community
  const { data: flairs } = await supabase
    .from("flairs")
    .select("id, name, color, created_at")
    .eq("community_id", community.id)
    .order("created_at", { ascending: true });

  // Fetch posts — include flair data via foreign key join
  const { data: posts } = await supabase
    .from("posts")
    .select(
      `
    id, title, body, image_url, link_url, type, created_at,
    is_removed, is_pinned,
    author_id,
    score,
    profiles:public_profiles!posts_author_id_fkey(username),
    votes(user_id, value),
    comments(id),
    flairs(id, name, color)
  `,
    )
    .eq("community_id", community.id)
    .order("created_at", { ascending: false });

  const enrichedPosts = (posts ?? [])
    .filter((p) => isCreator || !p.is_removed)
    .map((p) => ({
      ...p,
      score: p.score ?? 0,
      userVote: getUserVote(p.votes, user.id),
      commentCount: p.comments?.length ?? 0,
      flair: Array.isArray(p.flairs)
        ? (p.flairs[0] ?? null)
        : (p.flairs ?? null),
    }));

  return (
    <CommunityPage
      community={community}
      memberCount={memberCount ?? 0}
      isMember={!!membership}
      isCreator={isCreator}
      posts={enrichedPosts}
      flairs={flairs ?? []}
      userId={user.id}
      ban={ban}
      bans={bans}
      reports={reports}
    />
  );
}
