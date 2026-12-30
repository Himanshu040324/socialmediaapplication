import { getFirstPage, getPage } from "@/lib/paging";
import { getRateLimitError } from "@/lib/rateLimits";

// The same number as in enforce_block_total in the database.
const BLOCK_LIMIT = 1000;

// Last blocked first. Two people never have the same place.
const NEWEST_FIRST = [
  { name: "created_at", ascending: false },
  { name: "blocked_id", ascending: false },
];

function toPerson({ blocked_id, profiles }) {
  return { id: blocked_id, name: profiles.username };
}

// Loads one page of the people that the viewer has blocked. The database shows nobody
// anyone else's. `options` are the ones of getPage in lib/paging.js.
export async function getBlockedPage(supabase, { viewerId }, options) {
  const request = supabase
    .from("user_blocks")
    .select(
      `
      blocked_id, created_at,
      profiles:public_profiles!user_blocks_blocked_id_fkey!inner(username)
    `,
    )
    .eq("blocker_id", viewerId);

  const { items, ...page } = await getPage(request, NEWEST_FIRST, options);
  return { ...page, items: items.map(toPerson) };
}

// The first page, for the server (see getFirstPage in lib/paging.js).
export function getFirstBlockedPage(supabase, query) {
  return getFirstPage(getBlockedPage, supabase, query);
}

// Whether the viewer has blocked someone.
export async function isPersonBlocked(supabase, { viewerId, personId }) {
  const { data, error } = await supabase
    .from("user_blocks")
    .select("blocked_id")
    .eq("blocker_id", viewerId)
    .eq("blocked_id", personId)
    .maybeSingle();

  // The page then offers to block them, and doing that twice does no harm.
  if (error) {
    console.error("Could not check whether someone is blocked:", error.message);
    return false;
  }
  return data !== null;
}

// Messages for errors from the database when someone blocks a person, by their code.
const ERRORS = new Map([
  ["23503", "This account no longer exists."],
  ["23514", "You can't block yourself."],
  [
    "PT409",
    `You can block ${BLOCK_LIMIT.toLocaleString("en-US")} people. Unblock someone first.`,
  ],
]);

// The message for an error, or null when it isn't one of these.
export function getBlockError(error) {
  return getRateLimitError(error) ?? ERRORS.get(error.code) ?? null;
}
