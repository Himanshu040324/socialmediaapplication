"use client";

import { useId, useState } from "react";
import { addModerator } from "@/actions/moderatorActions";
import { MODERATOR_LIMIT } from "@/lib/moderators";
import { useSaveChange } from "@/lib/useSaveChange";

const CONNECTION_ERROR =
  "Could not add the moderator. Check your connection and try again.";

// Asks for the username of a member who should become a moderator.
export default function AddModeratorForm({ communityId }) {
  const [name, setName] = useState("");
  const [added, setAdded] = useState("");
  const { save, isPending, error, setError } = useSaveChange(CONNECTION_ERROR);
  const id = useId();

  function handleChange(event) {
    setName(event.target.value);
    setError("");
    setAdded("");
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isPending) return;

    setAdded("");
    save(
      () => addModerator(communityId, name),
      () => {
        setAdded("Added. They get a notification about it.");
        setName("");
      },
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 border-t border-mv-border pt-3 text-left"
    >
      <label htmlFor={id} className="text-xs font-semibold text-mv-text">
        Add a moderator
      </label>
      <p id={`${id}-help`} className="text-xs text-mv-muted">
        Only members of this community, up to {MODERATOR_LIMIT}. They can remove and restore
        posts and comments, pin posts, ban people, handle reports and manage flairs. They
        can&apos;t change who moderates.
      </p>
      <div className="flex gap-2">
        <input
          id={id}
          value={name}
          onChange={handleChange}
          placeholder="Username"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-describedby={`${id}-help`}
          className="h-9 min-w-0 flex-1 rounded-lg border border-mv-border bg-mv-surface-2 px-3 text-sm text-mv-text placeholder-mv-dim outline-none transition-colors focus:border-mv-primary"
        />
        {/* Not `disabled` while saving, or keyboard users would lose their place. */}
        <button
          type="submit"
          aria-disabled={isPending}
          className="h-9 shrink-0 rounded-lg bg-mv-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-mv-primary/90 aria-disabled:opacity-50"
        >
          {isPending ? "Adding…" : "Add"}
        </button>
      </div>
      <p role="status" className="text-xs text-mv-muted empty:hidden">
        {added}
      </p>
      {error && (
        <p role="alert" className="text-xs text-red-400 wrap-anywhere">
          {error}
        </p>
      )}
    </form>
  );
}
