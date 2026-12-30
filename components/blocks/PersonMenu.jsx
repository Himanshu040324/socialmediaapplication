"use client";

import { useRef, useState } from "react";
import { Ban } from "lucide-react";
import BlockDialog from "@/components/blocks/BlockDialog";
import { personMenuHandle } from "@/components/blocks/personMenuHandle";
import ErrorToast from "@/components/ErrorToast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useBlock } from "@/lib/useBlock";

// The menu to block or unblock the person who wrote a post or comment. The layout has it
// once, because a long list has many buttons for it (see PersonMenuButton).
export default function PersonMenu() {
  // The payload of the button, while the dialog is open.
  const [blocking, setBlocking] = useState(null);
  const buttonRef = useRef(null);
  const { unblock, isPending, error, clearError } = useBlock();

  function getFinalFocus() {
    const button = buttonRef.current;
    return button?.isConnected ? button : blocking.fallbackFocusRef?.current;
  }

  return (
    <>
      <DropdownMenu
        handle={personMenuHandle}
        onOpenChange={(isOpen, { trigger }) => {
          if (isOpen) buttonRef.current = trigger;
        }}
      >
        {({ payload }) =>
          payload && (
            <DropdownMenuContent
              align="end"
              className="w-auto max-w-[min(20rem,calc(100vw-1rem))] rounded-xl border border-mv-border bg-mv-surface font-sans text-mv-muted ring-0"
            >
              <DropdownMenuItem
                onClick={() =>
                  payload.isBlocked ? unblock(payload.person.id) : setBlocking(payload)
                }
                disabled={isPending}
                className="cursor-pointer rounded-lg px-3 py-2 text-xs font-medium wrap-anywhere focus:bg-mv-surface-2 focus:text-mv-text"
              >
                <Ban className="size-3.5" aria-hidden="true" />
                {payload.isBlocked ? "Unblock" : "Block"} u/{payload.person.name}
              </DropdownMenuItem>
            </DropdownMenuContent>
          )
        }
      </DropdownMenu>

      {blocking && (
        <BlockDialog
          person={blocking.person}
          onClose={() => setBlocking(null)}
          finalFocus={getFinalFocus}
        />
      )}
      <ErrorToast message={error} onDismiss={clearError} />
    </>
  );
}
