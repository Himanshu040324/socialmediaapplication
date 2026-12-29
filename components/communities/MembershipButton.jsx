"use client";

// "Join", or "Leave" for members. `onToggle` changes it, and `isSaving` is true until
// that is saved.
export default function MembershipButton({ isMember, isSaving, onToggle }) {
  function handleClick(event) {
    // The second click of a double click would undo the first one.
    if (isSaving || event.detail > 1) return;
    onToggle();
  }

  // Not `disabled` while saving, or keyboard users would lose their place.
  return (
    <button
      type="button"
      onClick={handleClick}
      aria-disabled={isSaving}
      className={`shrink-0 text-xs font-semibold px-4 py-2 rounded-xl border transition-colors aria-disabled:opacity-50
        ${
          isMember
            ? "text-mv-muted border-mv-border hover:text-red-400 hover:border-red-400/40"
            : "text-white bg-mv-primary border-mv-primary hover:bg-mv-primary/90"
        }`}
    >
      {isMember ? "Leave" : "Join"}
    </button>
  );
}
