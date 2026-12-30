import Link from "next/link";
import BlockedPeople from "@/components/blocks/BlockedPeople";
import { requireUser } from "@/lib/auth";
import { getFirstBlockedPage } from "@/lib/blocks";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Blocked people | sma" };

export default async function BlockedPeoplePage() {
  const user = await requireUser();
  const supabase = await createClient();

  const query = { viewerId: user.id };

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 font-sans">
      <Link
        href="/settings"
        className="text-xs font-medium text-mv-muted transition-colors hover:text-mv-text"
      >
        ← Settings
      </Link>
      <h1 className="mt-3 text-base font-bold tracking-tight text-mv-text">
        Blocked people
      </h1>
      <p className="mb-6 mt-1 text-xs text-mv-muted">
        You don&apos;t see their posts and comments, and you don&apos;t get notifications
        about what they write. They aren&apos;t told, and they can still see and answer what
        you post. In communities that you moderate, their posts and comments are only closed,
        so that you can still check them.
      </p>

      <BlockedPeople query={query} firstPage={await getFirstBlockedPage(supabase, query)} />
    </div>
  );
}
