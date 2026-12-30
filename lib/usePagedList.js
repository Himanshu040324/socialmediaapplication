"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/utils/supabase/client";

// Every list as it was last shown, by the first page that the server sent. Back
// and Forward show that same first page again, so the items below it return too
// and the browser can scroll to the same place. A new visit gets a new first page.
const shownLists = new WeakMap();

function openList({ listKey, firstPage, markLoaded, applyLaterChanges }) {
  const shown = shownLists.get(firstPage);
  const { cursor, hasMore } = shown ?? firstPage;

  return {
    listKey,
    cursor,
    hasMore,
    items: shown ? applyLaterChanges(shown.items) : markLoaded(firstPage.items),
    status: !shown && firstPage.failed ? "error" : "idle",
  };
}

// An item can move down while someone scrolls, and then it is in a later page too.
function getNewItems(items, moreItems) {
  const shownIds = new Set(items.map((item) => item.id));
  return moreItems.filter(({ id }) => !shownIds.has(id));
}

// A list that loads the next page when `loadMore` is called. `status` is "idle",
// "loading" or "error".
//
// - `loadPage` loads one page (see getPage in lib/paging.js), and `query` and `firstPage`
//   are what the server called it with and what it got.
// - The list starts again from its first page when `listKey` changes.
// - `markLoaded` gets the items that just arrived, and `applyLaterChanges` brings items
//   up to date with what the user changed since then. Both return the items.
export function usePagedList({
  listKey,
  query,
  firstPage,
  loadPage,
  markLoaded,
  applyLaterChanges,
}) {
  const openFirstPage = () =>
    openList({ listKey, firstPage, markLoaded, applyLaterChanges });
  const [list, setList] = useState(openFirstPage);
  const requestRef = useRef(null);

  if (list.listKey !== listKey) setList(openFirstPage());

  useEffect(() => {
    shownLists.set(firstPage, list);
  }, [firstPage, list]);

  // Stops a request for a list that is no longer shown.
  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [listKey]);

  // Changes the list, unless another one has taken its place in the meantime.
  function changeList(getChanges) {
    setList((current) =>
      current.listKey === listKey ? { ...current, ...getChanges(current) } : current,
    );
  }

  async function loadMore() {
    if (requestRef.current || !list.hasMore) return;

    const request = new AbortController();
    requestRef.current = request;
    changeList(() => ({ status: "loading" }));

    const page = await loadPage(createClient(), query, {
      cursor: list.cursor,
      signal: request.signal,
    }).catch((error) => ({ error }));

    if (request.signal.aborted) return;
    requestRef.current = null;

    if (page.error) {
      console.error(page.error.message);
      changeList(() => ({ status: "error" }));
      return;
    }

    changeList(({ items }) => ({
      items: [...items, ...markLoaded(getNewItems(items, page.items))],
      cursor: page.cursor,
      hasMore: page.hasMore,
      status: "idle",
    }));
  }

  function changeItems(getItems) {
    changeList(({ items }) => ({ items: getItems(items) }));
  }

  return {
    items: list.items,
    hasMore: list.hasMore,
    status: list.status,
    loadMore,
    changeItems,
  };
}
