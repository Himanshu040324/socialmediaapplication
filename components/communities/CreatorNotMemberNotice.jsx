// Creators join their own community when they create it. This is for when that failed.
// `children` is the button to join.
export default function CreatorNotMemberNotice({ children }) {
  return (
    <div className="mb-4 px-4 py-3 rounded-xl border border-mv-border bg-mv-surface flex items-center justify-between gap-4">
      <div role="status">
        <p className="text-sm font-semibold text-mv-text">
          You&apos;re not a member of your community yet
        </p>
        <p className="text-xs text-mv-muted mt-1">
          The community was created, but you weren&apos;t added to it. Join to see
          its posts in your Joined feed.
        </p>
      </div>
      {children}
    </div>
  );
}
