import { redirect } from "next/navigation";
import CreatePost from "@/components/posts/CreatePost";
import { requireUser } from "@/lib/auth";
import { getPostableCommunities } from "@/lib/memberships";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Create a post" };

// The same page as /submit, with this community already chosen.
export default async function CommunitySubmitPage({ params }) {
  const { name } = await params;
  const user = await requireUser();
  const supabase = await createClient();

  const communities = await getPostableCommunities(supabase, user.id);
  const community = communities?.find((item) => item.name === name);

  // The community page lets them join, tells them about a ban, or isn't found.
  if (communities && !community) redirect(`/c/${name}`);

  return (
    <CreatePost
      communities={communities}
      initialCommunity={community}
      userId={user.id}
      cancelHref={`/c/${name}`}
    />
  );
}
