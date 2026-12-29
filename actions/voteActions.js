"use server";

import { createClient } from "@/utils/supabase/server";
import { requireUser } from "@/lib/auth";
import { getRateLimitError } from "@/lib/rateLimits";
import { isUuid } from "@/lib/validation";

const SAVE_ERROR = "Could not save your vote. Please try again.";
const BANNED_ERROR = "You're banned from this community, so you can't vote in it.";

// For each kind of target: where its votes are stored, and the database function
// that tells whether the user is banned from its community.
const VOTE_TARGETS = new Map([
  [
    "post",
    { table: "votes", idColumn: "post_id", banCheck: "is_banned_from_post" },
  ],
  [
    "comment",
    {
      table: "comment_votes",
      idColumn: "comment_id",
      banCheck: "is_banned_from_comment",
    },
  ],
]);

function saveFailed(error) {
  const limitError = getRateLimitError(error);
  if (limitError) return { error: limitError };

  console.error("Could not save the vote:", error.message);
  return { error: SAVE_ERROR };
}

function writeVote(supabase, { table, idColumn }, { id, userId, value }) {
  const votes = supabase.from(table);

  if (value === 0) {
    return votes.delete().eq(idColumn, id).eq("user_id", userId);
  }
  return votes.upsert(
    { [idColumn]: id, user_id: userId, value },
    { onConflict: `${idColumn},user_id` },
  );
}

// Saves the user's vote: 1 is up, -1 is down and 0 takes the vote back. The
// database updates the score itself.
export async function castVote({ type, id }, value) {
  const user = await requireUser();

  const target = VOTE_TARGETS.get(type);
  if (!target || !isUuid(id) || ![1, 0, -1].includes(value)) {
    return { error: SAVE_ERROR };
  }

  const supabase = await createClient();

  // The database refuses these votes too, but it skips a refused "take back"
  // without an error, which would look like it worked.
  const { data: isBanned, error: banError } = await supabase.rpc(
    target.banCheck,
    { target_id: id },
  );
  if (banError) return saveFailed(banError);
  if (isBanned) return { error: BANNED_ERROR };

  const { error } = await writeVote(supabase, target, {
    id,
    userId: user.id,
    value,
  });
  if (error) return saveFailed(error);

  return { success: true };
}
