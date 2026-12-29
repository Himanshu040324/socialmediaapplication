"use server";

import { requireUser } from "@/lib/auth";
import { addMember } from "@/lib/memberships";
import { isUuid } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const JOIN_ERROR = "Could not join the community. Please try again.";
const LEAVE_ERROR = "Could not leave the community. Please try again.";

// Messages for errors from the database, by their code.
const JOIN_REFUSALS = new Map([
  ["42501", "You're banned from this community, so you can't join it."],
  ["23503", "This community no longer exists."],
]);

// Joining twice is fine, for example when the user already joined in another tab.
export async function joinCommunity(communityId) {
  const user = await requireUser();

  if (!isUuid(communityId)) return { error: JOIN_ERROR };

  const supabase = await createClient();
  const { error } = await addMember(supabase, { communityId, userId: user.id });

  if (JOIN_REFUSALS.has(error?.code)) {
    return { error: JOIN_REFUSALS.get(error.code) };
  }
  if (error) {
    console.error("Could not join the community:", error.message);
    return { error: JOIN_ERROR };
  }
  return { success: true };
}

// Leaving a community that the user isn't in is fine too.
export async function leaveCommunity(communityId) {
  const user = await requireUser();

  if (!isUuid(communityId)) return { error: LEAVE_ERROR };

  const supabase = await createClient();
  const { error } = await supabase
    .from("community_members")
    .delete()
    .eq("community_id", communityId)
    .eq("user_id", user.id);

  if (error) {
    console.error("Could not leave the community:", error.message);
    return { error: LEAVE_ERROR };
  }
  return { success: true };
}
