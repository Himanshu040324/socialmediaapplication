import Link from "next/link";
import { SearchX } from "lucide-react";
import StatusMessage, { PRIMARY_ACTION } from "@/components/status/StatusMessage";

export const metadata = { title: "User not found" };

export default function UserNotFound() {
  return (
    <StatusMessage
      icon={SearchX}
      title="User not found"
      text="Nobody has this username. Check the spelling. An account that was deleted has no page any more."
    >
      <Link href="/feed" className={PRIMARY_ACTION}>Go to the feed</Link>
    </StatusMessage>
  );
}
