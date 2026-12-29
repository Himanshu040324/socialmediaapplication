"use client";

import { useOptimistic, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getFeedHref } from "@/lib/feedView";

// The chosen tab, filter and flair. A new choice shows at once and goes into the
// address, and `isPending` is true until its posts are there.
export function useFeedView(currentView) {
  const router = useRouter();
  const pathname = usePathname();
  const [view, showView] = useOptimistic(currentView);
  const [isPending, startTransition] = useTransition();

  function changeView(changes) {
    const nextView = { ...view, ...changes };

    startTransition(() => {
      showView(nextView);
      router.push(getFeedHref(pathname, nextView), { scroll: false });
    });
  }

  return { view, isPending, changeView };
}
