import FeedClient from "@/components/FeedClient";
import { requireUser } from "@/lib/auth";
import { getFirstFeedPage } from "@/lib/feed";
import { parseFeedView } from "@/lib/feedView";
import { hasJoinedCommunities } from "@/lib/memberships";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Feed" };

export default async function FeedPage({ searchParams }) {
  const user = await requireUser();
  const supabase = await createClient();

  const { sort, filter } = parseFeedView(await searchParams);
  const joinedOnly = filter === "joined";
  const query = { viewerId: user.id, sort, joinedOnly };

  const [firstPage, hasJoined] = await Promise.all([
    getFirstFeedPage(supabase, query),
    joinedOnly ? hasJoinedCommunities(supabase, user.id) : true,
  ]);

  return (
    <FeedClient
      view={{ sort, filter }}
      query={query}
      firstPage={firstPage}
      hasJoined={hasJoined}
    />
  );
}
