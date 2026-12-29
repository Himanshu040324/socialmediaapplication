import { getCommunityBan } from "@/lib/communityBans";
import { isCommunityMember } from "@/lib/memberships";

const UNKNOWN_REASON = "The post was not accepted. Reload the page and try again.";

// Whether the flair still exists and belongs to the community.
async function isFlairAvailable(supabase, { communityId, flairId }) {
  const { data, error } = await supabase
    .from("flairs")
    .select("id")
    .eq("id", flairId)
    .eq("community_id", communityId)
    .maybeSingle();

  if (error) throw new Error(`Could not check the flair: ${error.message}`);
  return data !== null;
}

// Why the database's rules refused a new post, as a message for the person who
// wrote it. `flairId` is null for a post without a flair.
export async function getPostRefusal(supabase, { community, flairId, userId }) {
  const { id: communityId, name } = community;

  try {
    if (await getCommunityBan(supabase, communityId, userId)) {
      return `You're banned from c/${name}, so you can't post in it.`;
    }
    if (flairId && !(await isFlairAvailable(supabase, { communityId, flairId }))) {
      return `This flair is no longer available in c/${name}. Choose another one.`;
    }
    if (!(await isCommunityMember(supabase, { communityId, userId }))) {
      return `Only members can post in c/${name}. Join it, then try again.`;
    }
  } catch (error) {
    console.error(error.message);
  }

  return UNKNOWN_REASON;
}
