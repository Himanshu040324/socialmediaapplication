import Link from "next/link";
import { CirclePlus, TrendingUp } from "lucide-react";
import { COMMUNITIES_PATH } from "@/lib/communityView";
import { TRENDING_DAYS } from "@/lib/trending";

const NO_COMMUNITIES = {
  icon: CirclePlus,
  title: "No communities yet",
  text: "Be the first to create one.",
  href: "/communities/create",
  action: "Create a community",
};

const NOTHING_TRENDING = {
  icon: TrendingUp,
  title: "Nothing is trending right now",
  text: `Nobody posted or commented in the last ${TRENDING_DAYS} days. A community shows up here as soon as someone does.`,
  href: COMMUNITIES_PATH,
  action: "See all communities",
};

// `sort` is the list that has no communities.
export default function CommunitiesEmptyState({ sort }) {
  const { icon: Icon, title, text, href, action } =
    sort === "top" ? NOTHING_TRENDING : NO_COMMUNITIES;

  return (
    <div className="flex flex-col items-center gap-3 px-6 py-20 text-center">
      <Icon size={40} strokeWidth={1.2} className="mb-2 text-mv-dim" aria-hidden="true" />
      <p className="text-lg font-bold text-mv-text">{title}</p>
      <p className="mb-2 max-w-sm text-sm text-mv-muted">{text}</p>
      <Link
        href={href}
        className="rounded-[10px] bg-mv-primary px-4.5 py-2.5 text-[13px] font-semibold tracking-[0.02em] text-mv-text transition hover:opacity-90 active:scale-[0.97]"
      >
        {action}
      </Link>
    </div>
  );
}
