"use client";

import { useEffect } from "react";

const QUESTION = "Leave this page? What you wrote will be lost.";

function confirmLeaving() {
  return window.confirm(QUESTION);
}

// Whether a click opens another page of this app in the same tab. The browser itself asks
// before it opens another website.
function opensAnotherPage(event) {
  const link = event.target.closest?.("a[href]");
  const isPlainClick =
    event.button === 0 &&
    !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);

  return (
    link !== null &&
    isPlainClick &&
    link.target !== "_blank" &&
    link.origin === window.location.origin
  );
}

// Asks the user before they leave the page, as long as `isNeeded` is true. That covers
// links, closing or reloading the tab, and the Back button in browsers that let a page do
// that. In other browsers, Back works without a question.
export function useLeaveWarning(isNeeded) {
  useEffect(() => {
    if (!isNeeded) return;

    function handleUnload(event) {
      event.preventDefault();
    }

    function handleClick(event) {
      if (!opensAnotherPage(event) || confirmLeaving()) return;
      event.preventDefault();
      event.stopPropagation();
    }

    // Back and Forward. When they leave the app, the browser asks.
    function handleNavigate(event) {
      if (event.navigationType !== "traverse" || !event.cancelable) return;
      if (event.destination.sameDocument && !confirmLeaving()) event.preventDefault();
    }

    const { navigation } = window;
    window.addEventListener("beforeunload", handleUnload);
    // Before the links themselves get the click.
    document.addEventListener("click", handleClick, true);
    navigation?.addEventListener("navigate", handleNavigate);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      document.removeEventListener("click", handleClick, true);
      navigation?.removeEventListener("navigate", handleNavigate);
    };
  }, [isNeeded]);
}
