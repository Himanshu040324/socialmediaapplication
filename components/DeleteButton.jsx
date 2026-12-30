"use client";

import ConfirmButton from "@/components/ConfirmButton";

// Deletes the user's own post or comment, after asking whether they are sure. `type`
// is "post" or "comment", and `description` says what is lost.
export default function DeleteButton({
  type,
  description,
  onDelete,
  onDeleted,
  className,
}) {
  return (
    <ConfirmButton
      label="Delete"
      title={`Delete this ${type}?`}
      description={description}
      pendingLabel="Deleting…"
      connectionError={`Could not delete the ${type}. Check your connection and try again.`}
      onConfirm={onDelete}
      onConfirmed={onDeleted}
      className={className}
    />
  );
}
