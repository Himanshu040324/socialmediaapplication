import Link from "next/link";
import { SearchX } from "lucide-react";
import StatusMessage, { PRIMARY_ACTION } from "@/components/status/StatusMessage";

export const metadata = { title: "Post not found" };

export default function PostNotFound() {
  return (
    <StatusMessage
      icon={SearchX}
      title="Post not found"
      text="There is no post at this address. The link may be wrong, or the post is gone."
    >
      <Link href="/feed" className={PRIMARY_ACTION}>Go to the feed</Link>
    </StatusMessage>
  );
}
