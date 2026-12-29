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
