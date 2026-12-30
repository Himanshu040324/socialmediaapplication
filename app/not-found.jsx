import Link from "next/link";
import { SearchX } from "lucide-react";
import StatusFrame from "@/components/status/StatusFrame";
import StatusMessage, { PRIMARY_ACTION } from "@/components/status/StatusMessage";

export const metadata = { title: "Page not found" };

// For addresses that don't exist. The start page sends people who are signed in to the feed.
export default function NotFoundPage() {
  return (
    <StatusFrame>
      <StatusMessage
        icon={SearchX}
        title="Page not found"
        text="There is nothing at this address. The link may be wrong or out of date."
      >
        <Link href="/" className={PRIMARY_ACTION}>Go to the start page</Link>
      </StatusMessage>
    </StatusFrame>
  );
}
