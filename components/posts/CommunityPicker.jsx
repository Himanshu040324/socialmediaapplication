import Image from "next/image";
import { Users } from "lucide-react";

function CommunityIcon({ community }) {
  if (!community) return <Users size={14} className="text-mv-dim" />;

  if (community.avatarUrl) {
    return (
      <Image
        src={community.avatarUrl}
        alt=""
        width={28}
        height={28}
        // Next.js refuses hosts it isn't configured for, and gains nothing by
        // resizing a picture this small.
        unoptimized
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <span className="text-xs font-bold text-mv-primary">
      {community.name[0].toUpperCase()}
    </span>
  );
}

// Chooses the community of a new post. `community` is the chosen one, or null.
export default function CommunityPicker({ communities, community, onChange, error, ref }) {
  return (
    <div className="mb-4 space-y-1.5">
      <label htmlFor="community" className="text-xs font-semibold text-mv-muted">
        Community
      </label>
      <div className="relative w-full sm:max-w-xs">
        <div className="absolute inset-y-0 left-2.5 flex items-center gap-2.5 pointer-events-none">
          <span className="w-7 h-7 rounded-lg border border-mv-border overflow-hidden bg-mv-primary/10 flex items-center justify-center shrink-0">
            <CommunityIcon community={community} />
          </span>
          {/* Not in the options, or typing a name couldn't jump to it. */}
          {community && <span className="text-sm text-mv-dim">c/</span>}
        </div>
        <select
          ref={ref}
          id="community"
          value={community?.id ?? ""}
          onChange={(e) => onChange(communities.find(({ id }) => id === e.target.value))}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "community-error" : undefined}
          className={`w-full h-11 bg-mv-surface border rounded-xl pr-3 text-sm text-ellipsis outline-none cursor-pointer transition-colors
            ${community ? "pl-[3.75rem] text-mv-text font-semibold" : "pl-12 text-mv-muted"}
            ${error ? "border-red-400/50 focus:border-red-400" : "border-mv-border hover:border-mv-primary/40 focus:border-mv-primary/50"}`}
        >
          <option value="" disabled hidden>
            Choose a community
          </option>
          {communities.map(({ id, name }) => (
            <option key={id} value={id} className="bg-mv-surface-2 text-mv-text">
              {name}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id="community-error" className="text-xs text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
