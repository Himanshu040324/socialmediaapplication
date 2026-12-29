// Karma = sum of all votes received on the user's posts.
export async function getKarma(supabase, userId) {
  const { data, error } = await supabase.rpc("get_karma", { target_id: userId });

  // Karma is a small detail, so a failed query shouldn't take the page down.
  if (error) {
    console.error("Could not load karma:", error.message);
    return 0;
  }

  return data;
}
