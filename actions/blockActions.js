"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth";
import { getBlockError } from "@/lib/blocks";
import { isUuid } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const BLOCK_ERROR = "Could not block this person. Please try again.";
const UNBLOCK_ERROR = "Could not unblock this person. Please try again.";

// Both actions end with `refresh`. It loads the open page again and makes the browser forget
// all others, so that the Back button doesn't show what was there before.

// Blocking someone twice is fine, for example when they were already blocked in another tab.
// The database fills in who blocks.
export async function blockPerson(personId) {
  await requireUser();

  if (!isUuid(personId)) return { error: BLOCK_ERROR };

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_blocks")
    .upsert(
      { blocked_id: personId },
      { onConflict: "blocker_id,blocked_id", ignoreDuplicates: true },
    );

  if (error) {
    const message = getBlockError(error);
    if (!message) console.error("Could not block someone:", error.message);
    return { error: message ?? BLOCK_ERROR };
  }

  refresh();
  return { success: true };
}

// Unblocking someone who isn't blocked is fine too.
export async function unblockPerson(personId) {
  const user = await requireUser();

  if (!isUuid(personId)) return { error: UNBLOCK_ERROR };

  const supabase = await createClient();
  const { error } = await supabase
    .from("user_blocks")
    .delete()
    .eq("blocker_id", user.id)
    .eq("blocked_id", personId);

  if (error) {
    console.error("Could not unblock someone:", error.message);
    return { error: UNBLOCK_ERROR };
  }

  refresh();
  return { success: true };
}
