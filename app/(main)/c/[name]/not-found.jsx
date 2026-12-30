import Link from "next/link";
import { SearchX } from "lucide-react";
import StatusMessage, { PRIMARY_ACTION } from "@/components/status/StatusMessage";
import { COMMUNITIES_PATH } from "@/lib/communityView";

export const metadata = { title: "Community not found" };

export default function CommunityNotFound() {
  return (
    <StatusMessage
      icon={SearchX}
      title="Community not found"
      text="There is no community with this name. Check the spelling, or look for it in the list."
    >
      <Link href={COMMUNITIES_PATH} className={PRIMARY_ACTION}>See all communities</Link>
    </StatusMessage>
  );
}
