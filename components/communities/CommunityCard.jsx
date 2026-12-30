import { Users } from "lucide-react";
import ContentLink from "@/components/navigation/ContentLink";

// The first cards appear one after the other, and all others at once.
const STAGGERED_CARDS = 8;
const STAGGER_IN_MS = 50;

function Avatar({ name, url }) {
  return (
    <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border-[0.5px] border-mv-border bg-mv-surface-2">
      {url ? (
        <img src={url} alt="" className="size-full object-cover" />
      ) : (
        <span className="text-lg font-bold text-mv-accent">{name[0].toUpperCase()}</span>
      )}
    </div>
  );
}

// One community in a list. `index` is its place in the list.
export default function CommunityCard({ community, index }) {
  const { name, description, avatarUrl, membership, activePeople } = community;
  const { isMember, memberCount } = membership;
  const href = `/c/${name}`;

  return (
    <li
      style={{
        animationDelay: index < STAGGERED_CARDS ? `${index * STAGGER_IN_MS}ms` : "0ms",
      }}
      className="flex min-w-0 animate-in flex-col gap-3.5 rounded-[14px] border-[0.5px] border-mv-border bg-mv-surface p-5 fade-in slide-in-from-bottom-4 fill-mode-both duration-500 transition-[border-color,translate] hover:-translate-y-0.5 hover:border-mv-primary motion-reduce:animate-none"
    >
      <div className="flex items-center justify-between">
        <Avatar name={name} url={avatarUrl} />
        {isMember && (
          <span className="rounded-full border-[0.5px] border-mv-accent/25 bg-mv-accent/10 px-2.5 py-[3px] text-[11px] font-semibold tracking-[0.04em] text-mv-accent">
            Joined
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1.5">
        <h2 className="text-[15px] font-bold tracking-[-0.01em]">
          <ContentLink href={href} className="text-mv-text transition-colors hover:text-mv-accent">
            c/{name}
          </ContentLink>
        </h2>
        <p className="line-clamp-2 text-[13px] text-mv-muted">
          {description || "No description yet."}
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 border-t-[0.5px] border-mv-border pt-3 text-xs">
        <p className="flex flex-wrap items-center gap-x-3 text-mv-muted">
          <span className="flex items-center gap-1.5">
            <Users size={13} aria-hidden="true" />
            {memberCount} {memberCount === 1 ? "member" : "members"}
          </span>
          {activePeople !== undefined && <span>{activePeople} active this week</span>}
        </p>
        <ContentLink
          href={href}
          aria-label={`View c/${name}`}
          className="shrink-0 font-semibold tracking-[0.02em] text-mv-accent transition-colors hover:text-mv-text"
        >
          View →
        </ContentLink>
      </div>
    </li>
  );
}
