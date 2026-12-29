const TABS = [
  {
    sort: "hot",
    label: "Hot",
    icon: (
      <path d="M7 1C7 1 9.5 4 9.5 6.5C9.5 7.88 8.38 9 7 9C5.62 9 4.5 7.88 4.5 6.5C4.5 5.5 5 4.5 5 4.5C5 4.5 4 6 4 7.5C4 10.54 6.24 13 9 13C11.76 13 13 10.54 13 8C13 4 10 1 7 1Z" />
    ),
  },
  {
    sort: "new",
    label: "New",
    icon: (
      <>
        <circle cx="7" cy="7" r="5.5" />
        <path d="M7 4v3l2 1.5" />
      </>
    ),
  },
  { sort: "top", label: "Top", icon: <path d="M7 2L13 9H1L7 2Z" /> },
];

export default function SortTabs({ sort, onChange }) {
  return (
    <div className="flex items-center gap-1 mb-5 border-b border-mv-border">
      {TABS.map((tab) => (
        <button
          key={tab.sort}
          type="button"
          aria-pressed={sort === tab.sort}
          onClick={() => onChange(tab.sort)}
          className={`flex items-center gap-1.5 px-3 pb-3 text-sm font-semibold transition-all border-b-2 -mb-px
            ${
              sort === tab.sort
                ? "text-mv-text border-mv-primary"
                : "text-mv-dim border-transparent hover:text-mv-muted hover:border-mv-border"
            }`}
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 14 14"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {tab.icon}
          </svg>
          {tab.label}
        </button>
      ))}
    </div>
  );
}
