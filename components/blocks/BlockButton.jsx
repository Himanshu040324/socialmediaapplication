"use client";

import { useRef, useState } from "react";
import { Ban } from "lucide-react";
import BlockDialog from "@/components/blocks/BlockDialog";

// Blocks `person`, who has an `id` and a `name`, after asking whether the user is sure.
export default function BlockButton({ person, className }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const buttonRef = useRef(null);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsDialogOpen(true)}
        className={className}
      >
        <Ban size={11} aria-hidden="true" />
        Block
      </button>
      {isDialogOpen && (
        <BlockDialog
          person={person}
          onClose={() => setIsDialogOpen(false)}
          finalFocus={() => buttonRef.current}
        />
      )}
    </>
  );
}
