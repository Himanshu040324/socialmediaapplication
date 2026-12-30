"use client";

import { useEffect } from "react";

// One entry for each form on the page with text in it that isn't saved yet.
const formsWithText = new Set();

export function hasUnsavedText() {
  return formsWithText.size > 0;
}

// For forms in which people write something longer. `hasText` says whether there is text in
// it now that would be lost with the page.
export function useUnsavedText(hasText) {
  useEffect(() => {
    if (!hasText) return;

    const form = {};
    formsWithText.add(form);
    return () => formsWithText.delete(form);
  }, [hasText]);
}
