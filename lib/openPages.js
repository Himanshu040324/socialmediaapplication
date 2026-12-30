import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { getAdminAccess } from "@/lib/adminAuth";
import { requireUser } from "@/lib/auth";
import { getCommunityBan } from "@/lib/communityBans";
import { isModerator } from "@/lib/moderators";
import { getBlockedPost, getPost } from "@/lib/posts";
import { createClient } from "@/utils/supabase/server";

// What the pages with a post, a community or a person in their address show, for the page
// and for its title. cache() lets both share one lookup per request. Each function also
// decides who may see it, so a title can't show more than the page: it goes to another page,
// to the not-found page, or, when the database fails, to the error page.

export const openPost = cache(async (id) => {
  const user = await requireUser();
  const supabase = await createClient();

  const post =
    (await getPost(supabase, id, user.id)) ??
    (await getBlockedPost(supabase, id, user.id));
  if (!post) notFound();

  const { community } = post;
  const [isMod, { isAdmin }, ban] = await Promise.all([
    isModerator(supabase, community.id),
    getAdminAccess(),
    // A banned person can still read the post.
    getCommunityBan(supabase, community.id, user.id),
  ]);
  const canRemove = isMod || isAdmin;

  if (post.is_removed && !canRemove) redirect(`/c/${community.name}`);

  return { post, isMod, canRemove, ban };
});

export const openCommunity = cache(async (name) => {
  await requireUser();
  const supabase = await createClient();

  const { data: community, error } = await supabase
    .from("communities")
    .select(
      `
      id, name, description, banner_url, avatar_url, created_at,
      created_by,
      profiles:public_profiles!communities_created_by_fkey(username)
    `,
    )
    .eq("name", name)
    .maybeSingle();

  if (error) throw new Error(`Could not load the community: ${error.message}`);
  if (!community) notFound();

  return community;
});

export const openProfile = cache(async (username) => {
  await requireUser();
  const supabase = await createClient();

  // The name comes from the address, where "Jane Doe" is written as "Jane%20Doe".
  const { data: profile, error } = await supabase
    .from("public_profiles")
    .select("id, username, avatar_url, banner_url, bio, created_at")
    .eq("username", decodeURIComponent(username))
    .maybeSingle();

  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  if (!profile) notFound();

  return profile;
});
