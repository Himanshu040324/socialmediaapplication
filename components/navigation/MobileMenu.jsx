"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Menu, X } from "lucide-react";

// From this width on (Tailwind's `md`) the sidebar has its own place on the page.
const WIDE_SCREEN = "(min-width: 48rem)";

const ICON_BUTTON =
  "w-9 h-9 flex items-center justify-center shrink-0 rounded-xl text-mv-muted hover:text-mv-text hover:bg-mv-surface-2 transition-colors";

// The button in the top bar that opens the sidebar over the page on small screens.
// `children` is the sidebar.
export default function MobileMenu({ children }) {
  const [open, setOpen] = useState(false);

  // The top bar stays when the page changes, so the menu would stay open after going
  // Back, and after turning the phone when that makes room for the sidebar.
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const wideScreen = window.matchMedia(WIDE_SCREEN);

    window.addEventListener("popstate", close);
    wideScreen.addEventListener("change", close);
    return () => {
      window.removeEventListener("popstate", close);
      wideScreen.removeEventListener("change", close);
    };
  }, [open]);

  function handleClick(e) {
    if (e.target.closest("a")) setOpen(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger
        aria-label="Open menu"
        className={`${ICON_BUTTON} -ml-1.5 md:hidden`}
      >
        <Menu size={20} aria-hidden="true" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/60 transition-opacity duration-200 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          onClick={handleClick}
          className="fixed inset-y-0 left-0 z-50 flex w-64 max-w-[calc(100%-3rem)] flex-col border-r border-mv-border bg-mv-bg shadow-2xl outline-none transition-transform duration-200 data-starting-style:-translate-x-full data-ending-style:-translate-x-full motion-reduce:transition-none"
        >
          <div className="flex h-14 shrink-0 items-center gap-2 border-b border-mv-border px-3">
            <Dialog.Close
              aria-label="Close menu"
              className={`${ICON_BUTTON} -ml-1.5`}
            >
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
            <Dialog.Title className="font-[family-name:Syne,sans-serif] text-sm font-bold text-mv-text">
              Menu
            </Dialog.Title>
          </div>
          <div className="min-h-0 flex-1">{children}</div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
