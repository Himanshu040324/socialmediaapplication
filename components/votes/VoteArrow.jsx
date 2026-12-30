const DIRECTIONS = {
  up: {
    label: "Upvote",
    path: "M7 2L13 9H1L7 2Z",
    active: "text-mv-primary bg-mv-primary/10",
    idle: "text-mv-dim hover:text-mv-primary hover:bg-mv-primary/10",
  },
  down: {
    label: "Downvote",
    path: "M7 12L1 5H13L7 12Z",
    active: "text-mv-pink bg-mv-pink/10",
    idle: "text-mv-dim hover:text-mv-pink hover:bg-mv-pink/10",
  },
};

const SIZES = {
  sm: {
    button: "w-6 h-6 rounded-md disabled:opacity-40",
    icon: 11,
    strokeWidth: 1.4,
  },
  md: {
    button: "w-7 h-7 rounded-lg disabled:opacity-50",
    icon: 14,
    strokeWidth: 1.3,
  },
};

export default function VoteArrow({
  direction,
  name,
  size,
  isActive,
  disabled,
  onClick,
}) {
  const { label, path, active, idle } = DIRECTIONS[direction];
  const { button, icon, strokeWidth } = SIZES[size];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center justify-center transition-all ${button} ${isActive ? active : idle}`}
      aria-label={`${label} ${name}`}
      aria-pressed={isActive}
    >
      <svg width={icon} height={icon} viewBox="0 0 14 14" fill="none">
        <path
          d={path}
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          fill={isActive ? "currentColor" : "none"}
        />
      </svg>
    </button>
  );
}
