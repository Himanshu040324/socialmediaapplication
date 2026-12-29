"use client";

import { useState, useTransition } from "react";
import { callAction } from "@/lib/callAction";
import { useReloadPage } from "@/lib/useReloadPage";

// Saves a change with a server action and then loads the page again. `error` is the
// message to show when it couldn't be saved, which is `connectionError` when the
// server couldn't be reached.
export function useSaveChange(connectionError) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();
  const reloadPage = useReloadPage();

  // `onSaved` closes the form or dialog. That happens together with the reload, so
  // it stays open until the page shows the change.
  function save(action, onSaved) {
    setError("");
    startTransition(async () => {
      const result = await callAction(action, connectionError);
      if (result.error) {
        setError(result.error);
        return;
      }

      startTransition(() => {
        reloadPage();
        onSaved();
      });
    });
  }

  return { save, isPending, error, setError };
}
