import BookmarksPage from "@/components/bookmarks/BookmarksPage";
import { requireUser } from "@/lib/auth";
import { getFirstFeedPage } from "@/lib/feed";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Bookmarks | sma" };

export default async function BookmarksPageRoute() {
  const user = await requireUser();
  const supabase = await createClient();

  const query = { viewerId: user.id, bookmarkedOnly: true };

  return (
    <BookmarksPage query={query} firstPage={await getFirstFeedPage(supabase, query)} />
  );
}
