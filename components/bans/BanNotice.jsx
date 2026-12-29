// Tells someone who is banned from a community what they can still do there.
export default function BanNotice({ communityName, reason }) {
  return (
    <div
      role="status"
      className="mb-4 px-4 py-3 rounded-xl border border-mv-pink/25 bg-mv-pink/10"
    >
      <p className="text-sm font-semibold text-mv-text">
        You&apos;re banned from c/{communityName}
      </p>
      <p className="text-xs text-mv-muted mt-1">
        You can still read it, but you can&apos;t post, comment, vote or join.
      </p>
      {reason && (
        <p className="text-xs text-mv-muted mt-2">
          <span className="font-semibold text-mv-text">Reason:</span> {reason}
        </p>
      )}
    </div>
  );
}
