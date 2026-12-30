import CommunitiesPage from "@/components/communities/CommunitiesPage";
import { requireUser } from "@/lib/auth";
import { getFirstCommunityPage } from "@/lib/communities";
import { parseCommunitySort } from "@/lib/communityView";
import { createClient } from "@/utils/supabase/server";

export default async function CommunitiesPageRoute({ searchParams }) {
  const user = await requireUser();
  const supabase = await createClient();

  const { sort } = await searchParams;
  const query = { viewerId: user.id, sort: parseCommunitySort(sort) };

  return (
    <CommunitiesPage
      query={query}
      firstPage={await getFirstCommunityPage(supabase, query)}
    />
  );
}
