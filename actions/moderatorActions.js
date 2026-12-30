"use server";

import { requireUser } from "@/lib/auth";
import { getModeratorChangeError } from "@/lib/moderators";
import { getNameError, isUuid } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const REMOVE_ERROR = "Could not remove this moderator. Please try again.";

async function endRole(communityId, userId) {
  if (!isUuid(communityId) || !isUuid(userId)) return { error: REMOVE_ERROR };

  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_moderator", {
    target_community: communityId,
    target_user: userId,
  });

  return error ? { error: getModeratorChangeError(error) } : { success: true };
}

// Makes a member of the community a moderator, and the database notifies them. It also
// checks that the user created the community or is an admin.
export async function addModerator(communityId, input) {
  await requireUser();

  // People may type the name the way the app shows it.
  const name = String(input ?? "").trim().replace(/^(u\/|@)/i, "");
  const nameError = getNameError(name, "The username");
  if (nameError) return { error: nameError };
  if (!isUuid(communityId)) return { error: "Could not find this community." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_moderator", {
    target_community: communityId,
    target_username: name,
  });

  return error ? { error: getModeratorChangeError(error, name) } : { success: true };
}

// For the creator of the community and admins, which the database checks.
export async function removeModerator(communityId, userId) {
  await requireUser();
  return endRole(communityId, userId);
}

// For moderators who don't want to be one any more.
export async function stepDown(communityId) {
  const user = await requireUser();
  return endRole(communityId, user.id);
}
