// The user's ban from a community, or null when they aren't banned there.
export async function getCommunityBan(supabase, communityId, userId) {
  const { data, error } = await supabase
    .from("community_bans")
    .select("reason")
    .eq("community_id", communityId)
    .eq("user_id", userId)
    .maybeSingle();

  // Carrying on would treat a banned person as if they weren't.
  if (error) throw new Error(`Could not check for a ban: ${error.message}`);

  return data;
}

// Everyone banned from a community, newest first. The database only shows the
// list to the community's moderators and to admins.
export async function getBannedUsers(supabase, communityId) {
  const { data, error } = await supabase
    .from("community_bans")
    .select(
      `
      id, user_id, reason, created_at,
      profiles:public_profiles!community_bans_user_id_fkey(username)
    `,
    )
    .eq("community_id", communityId)
    .order("created_at", { ascending: false });

  if (error) throw new Error(`Could not load the bans: ${error.message}`);

  return data.map(({ id, user_id, reason, created_at, profiles }) => ({
    id,
    userId: user_id,
    username: profiles?.username ?? null,
    reason,
    bannedAt: created_at,
  }));
}
