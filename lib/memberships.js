// The code of an error from the database when a row is already there.
const ALREADY_THERE_CODE = "23505";

// Makes the user a member of a community. It isn't an error when they already are.
export async function addMember(supabase, { communityId, userId }) {
  const { error } = await supabase
    .from("community_members")
    .insert({ community_id: communityId, user_id: userId });

  return { error: error?.code === ALREADY_THERE_CODE ? null : error };
}

export async function isCommunityMember(supabase, { communityId, userId }) {
  const { data, error } = await supabase
    .from("community_members")
    .select("user_id")
    .eq("community_id", communityId)
    .eq("user_id", userId)
    .maybeSingle();

  // The page then offers to join, which does no harm to someone who is a member.
  if (error) {
    console.error("Could not check the membership:", error.message);
    return false;
  }

  return data !== null;
}

// Whether the user has joined any community at all.
export async function hasJoinedCommunities(supabase, userId) {
  const { data, error } = await supabase
    .from("community_members")
    .select("community_id")
    .eq("user_id", userId)
    .limit(1);

  // It only decides which message an empty feed shows.
  if (error) {
    console.error("Could not check the joined communities:", error.message);
    return true;
  }

  return data.length > 0;
}

// The communities where the user may post, each with its flairs, or null when they
// couldn't be loaded. Members and the creator may post, unless they are banned.
export async function getPostableCommunities(supabase, userId) {
  const { data, error } = await supabase
    .from("communities")
    .select(
      `
      id, name, avatar_url,
      flairs(id, name, color),
      community_members(user_id),
      community_bans(user_id)
    `,
    )
    .eq("community_members.user_id", userId)
    .eq("community_bans.user_id", userId)
    .or(`created_by.eq.${userId},community_members.not.is.null`)
    .is("community_bans", null)
    .order("name")
    .order("created_at", { referencedTable: "flairs" });

  if (error) {
    console.error("Could not load the communities to post in:", error.message);
    return null;
  }

  return data.map(({ id, name, avatar_url, flairs }) => ({
    id,
    name,
    avatarUrl: avatar_url,
    flairs,
  }));
}
