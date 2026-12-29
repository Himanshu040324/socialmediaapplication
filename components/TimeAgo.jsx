function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

// How long ago something happened. The browser works it out a moment after the
// server did, so the two may differ, and React shouldn't treat that as an error.
export default function TimeAgo({ date }) {
  return <span suppressHydrationWarning>{timeAgo(date)}</span>;
}
