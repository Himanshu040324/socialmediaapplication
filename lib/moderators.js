import { getRateLimitError } from "@/lib/rateLimits";
import { isUuid } from "@/lib/validation";

// The same number as in add_moderator in the database.
export const MODERATOR_LIMIT = 20;

const NOT_A_MODERATOR =
  "You're not a moderator of this community any more. Reload the page.";
const CHECK_ERROR = "Could not check whether you may do this. Please try again.";
const SAVE_ERROR = "Could not change the moderators. Please try again.";

// Whether the signed-in user may moderate the community: its creator and its moderators
// may. The database decides that, for the pages here and for its own access rules.
export async function isModerator(supabase, communityId) {
  const { data, error } = await supabase.rpc("moderates_community", {
    target_community: communityId,
  });

  if (error) throw new Error(`Could not check the moderator: ${error.message}`);
  return data;
}

// The same for server actions. Returns the `name` of the community, or an `error` to show
// when the user may not moderate there.
export async function checkModerator(supabase, communityId) {
  if (!isUuid(communityId)) return { error: NOT_A_MODERATOR };

  try {
    const [mayModerate, { data: community, error }] = await Promise.all([
      isModerator(supabase, communityId),
      supabase.from("communities").select("name").eq("id", communityId).maybeSingle(),
    ]);
    if (error) throw new Error(`Could not load the community: ${error.message}`);

    return mayModerate && community ? { name: community.name } : { error: NOT_A_MODERATOR };
  } catch (error) {
    console.error(error.message);
    return { error: CHECK_ERROR };
  }
}

// Everyone who moderates a community: its creator, and then the others in the order they
// were added. `community` needs `id`, `created_by`, `created_at` and `profiles`.
export async function getModerators(supabase, community) {
  const { data, error } = await supabase
    .from("community_moderators")
    .select(
      `
      user_id, created_at,
      profiles:public_profiles!community_moderators_user_id_fkey(username)
    `,
    )
    .eq("community_id", community.id)
    .order("created_at");

  if (error) throw new Error(`Could not load the moderators: ${error.message}`);

  const added = data.map(({ user_id, created_at, profiles }) => ({
    userId: user_id,
    username: profiles?.username ?? null,
    isCreator: false,
    since: created_at,
  }));
  if (!community.created_by) return added;

  return [
    {
      userId: community.created_by,
      username: community.profiles?.username ?? null,
      isCreator: true,
      since: community.created_at,
    },
    ...added,
  ];
}

// The ids of the people whom a moderator can't ban: for the creator of the community only
// themselves, and for other moderators everyone who moderates it. The database also protects
// admins, but nothing in the app says who is one.
export function getUnbannableIds({ viewerId, creatorId, moderatorIds }) {
  return viewerId === creatorId ? [creatorId] : [creatorId, ...moderatorIds];
}

// The same for a page that hasn't loaded the moderators.
export async function loadUnbannableIds(supabase, { communityId, viewerId }) {
  const { data, error } = await supabase
    .from("communities")
    .select("created_by, community_moderators(user_id)")
    .eq("id", communityId)
    .single();

  if (error) throw new Error(`Could not load the moderators: ${error.message}`);

  return getUnbannableIds({
    viewerId,
    creatorId: data.created_by,
    moderatorIds: data.community_moderators.map(({ user_id }) => user_id),
  });
}

// Why add_moderator in the database refused a person, by the `details` of its error.
const REFUSALS = new Map([
  ["unknown", (name) => `There is no u/${name}.`],
  ["creator", (name) => `u/${name} created this community and already moderates it.`],
  ["moderator", (name) => `u/${name} is already a moderator here.`],
  ["yourself", () => "You can't make yourself a moderator."],
  ["banned", (name) => `u/${name} is banned from this community. Unban them first.`],
  ["unavailable", (name) => `u/${name} can't be a moderator at the moment.`],
  ["not_member", (name) => `u/${name} has to join this community first.`],
  [
    "full",
    () =>
      `A community can have ${MODERATOR_LIMIT} moderators besides its creator. Remove one first.`,
  ],
]);

// Messages for other errors from the database, by their code.
const ERRORS = new Map([
  ["42501", "You can't change the moderators of this community. Reload the page."],
  ["PT404", "This has changed in the meantime. Reload the page."],
  // They left the community at the same moment.
  ["23503", "This person is no longer a member of this community."],
]);

// The message for an error of add_moderator or remove_moderator. `name` is the username.
export function getModeratorChangeError(error, name) {
  const refusal = error.code === "PT409" ? REFUSALS.get(error.details) : null;
  const message = refusal?.(name) ?? getRateLimitError(error) ?? ERRORS.get(error.code);
  if (message) return message;

  console.error("Could not change the moderators:", error.message);
  return SAVE_ERROR;
}
