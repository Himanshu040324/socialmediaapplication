"use server";

import { createClient } from "@/utils/supabase/server";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/validation";

const SAVE_ERROR = "Could not save your vote. Please try again.";

// Where the votes for each kind of target are stored.
const VOTE_TABLES = new Map([
  ["post", { table: "votes", idColumn: "post_id" }],
  ["comment", { table: "comment_votes", idColumn: "comment_id" }],
]);

// Saves the user's vote: 1 is up, -1 is down and 0 takes the vote back. The
// database updates the score itself.
export async function castVote({ type, id }, value) {
  const user = await requireUser();

  const target = VOTE_TABLES.get(type);
  if (!target || !isUuid(id) || ![1, 0, -1].includes(value)) {
    return { error: SAVE_ERROR };
  }

  const { table, idColumn } = target;
  const votes = (await createClient()).from(table);

  const { error } =
    value === 0
      ? await votes.delete().eq(idColumn, id).eq("user_id", user.id)
      : await votes.upsert(
          { [idColumn]: id, user_id: user.id, value },
          { onConflict: `${idColumn},user_id` },
        );

  if (error) {
    console.error("Could not save the vote:", error.message);
    return { error: SAVE_ERROR };
  }

  return { success: true };
}
