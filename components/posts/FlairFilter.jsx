import FlairBadge from "@/components/FlairBadge";

// `activeFlair` is the id of the chosen flair, or null for all posts.
export default function FlairFilter({ flairs, activeFlair, onChange }) {
  return (
    <div className="flex items-center gap-2 flex-wrap mb-5">
      <button
        type="button"
        onClick={() => onChange(null)}
        className={`inline-flex items-center text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all
          ${
            activeFlair === null
              ? "bg-mv-surface border-mv-primary/60 text-mv-text"
              : "bg-mv-surface-2 border-mv-border text-mv-dim hover:border-mv-dim hover:text-mv-muted"
          }`}
      >
        All
      </button>

      {flairs.map((flair) => (
        <FlairBadge
          key={flair.id}
          name={flair.name}
          color={flair.color}
          active={activeFlair === flair.id}
          onClick={() => onChange(activeFlair === flair.id ? null : flair.id)}
        />
      ))}

      {activeFlair && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="flex items-center gap-1 text-xs text-mv-dim hover:text-mv-muted transition-colors ml-1"
        >
          <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
            <path
              d="M2 2l10 10M12 2L2 12"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          Clear filter
        </button>
      )}
    </div>
  );
}
