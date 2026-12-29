"use client";

import { useState, useTransition } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { deletePost } from "@/actions/postActions";
import { callAction } from "@/lib/callAction";
import { rememberDeletion } from "@/lib/postChanges";
import { useReloadPage } from "@/lib/useReloadPage";

const CONNECTION_ERROR =
  "Could not delete the post. Check your connection and try again.";

// Deletes the user's own post, after asking whether they are sure.
export default function DeletePostButton({ postId, className }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const reloadPage = useReloadPage();

  function handleOpenChange(nextOpen) {
    if (isPending) return;
    setError("");
    setOpen(nextOpen);
  }

  function handleDelete() {
    setError("");
    startTransition(async () => {
      const result = await callAction(() => deletePost(postId), CONNECTION_ERROR);
      if (result.error) {
        setError(result.error);
        return;
      }
      rememberDeletion(postId);

      // Together, so the dialog stays until the page shows that the post is deleted.
      startTransition(() => {
        reloadPage();
        setOpen(false);
      });
    });
  }

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <AlertDialog.Trigger className={className}>Delete</AlertDialog.Trigger>

      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        <AlertDialog.Popup className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-mv-border bg-mv-surface p-5 font-sans shadow-2xl outline-none">
          <AlertDialog.Title className="text-sm font-bold text-mv-text">
            Delete this post?
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-1 mb-4 text-xs text-mv-muted">
            Its content and your name are erased, and this can&apos;t be undone. The
            comments stay.
          </AlertDialog.Description>

          {error && (
            <p role="alert" className="mb-4 text-xs text-red-400">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <AlertDialog.Close
              disabled={isPending}
              className="h-9 px-4 text-sm font-medium rounded-xl text-mv-muted hover:text-mv-text transition-colors disabled:opacity-40"
            >
              Cancel
            </AlertDialog.Close>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isPending}
              className="h-9 px-4 text-sm font-semibold rounded-xl border border-red-500/30 bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-40"
            >
              {isPending ? "Deleting…" : "Delete"}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
