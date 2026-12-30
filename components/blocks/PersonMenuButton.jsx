"use client";

import { Ellipsis } from "lucide-react";
import { personMenuHandle } from "@/components/blocks/personMenuHandle";
import { DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Opens the PersonMenu for the person who wrote a post or comment. `person` has an `id` and a
// `name`. When blocking them takes this button away, the element of `fallbackFocusRef` gets
// the focus.
export default function PersonMenuButton({
  person,
  isBlocked = false,
  fallbackFocusRef,
  className,
}) {
  return (
    <DropdownMenuTrigger
      handle={personMenuHandle}
      payload={{ person, isBlocked, fallbackFocusRef }}
      aria-label={`More actions for u/${person.name}`}
      className={cn(
        "flex size-7 items-center justify-center rounded-lg text-mv-dim transition-colors hover:bg-mv-surface-2 hover:text-mv-text data-popup-open:bg-mv-surface-2 data-popup-open:text-mv-text",
        className,
      )}
    >
      <Ellipsis size={15} aria-hidden="true" />
    </DropdownMenuTrigger>
  );
}
