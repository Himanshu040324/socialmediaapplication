import CreatePost from "@/components/posts/CreatePost";
import { requireUser } from "@/lib/auth";
import { getPostableCommunities } from "@/lib/memberships";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Create a post" };

export default async function SubmitPage() {
  const user = await requireUser();
  const supabase = await createClient();

  return (
    <CreatePost
      communities={await getPostableCommunities(supabase, user.id)}
      userId={user.id}
      cancelHref="/feed"
    />
  );
}
