"use client";

import { useEffect, useRef } from "react";

// Says whether the component has left the page, for something that takes long, such as
// an upload. Then the person doesn't want the rest of it any more.
export function useIsGone() {
  const isGone = useRef(false);

  useEffect(() => {
    isGone.current = false;
    return () => {
      isGone.current = true;
    };
  }, []);

  return () => isGone.current;
}
