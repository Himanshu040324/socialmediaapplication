// Tells a page when its notifications may have changed. The page then loads them again, so
// nothing about them is sent here.

// How long to wait before each new try when the live connection fails. After the last one,
// it only tries again when the person comes back to the page or is online again.
const RETRY_DELAYS = [2_000, 5_000, 15_000, 60_000];

// A connection that lasted this long worked, so the tries start again from the first one.
const STABLE_AFTER = 60_000;

// Connects the open tabs of this browser.
const TABS_CHANNEL = "notifications";

// Settles when the last live connection is closed. Until then, a new one to the same
// channel would get the old one back.
let lastClosing = Promise.resolve();

// Calls `onChange` right away and every time something may have changed. Returns a function
// that stops it.
//
// The database sends an empty message to a private channel that only this person can listen
// to (see 20261230080100_live_notifications.sql). Without that connection, the page is
// still right after it is loaded or shown again.
export function watchNotifications(supabase, userId, onChange) {
  let connection = null;
  let failures = 0;
  let retryTimer;

  // A hidden page catches up when it is shown again.
  function handleNews() {
    if (!document.hidden) onChange();
  }

  async function connect() {
    clearTimeout(retryTimer);
    const current = { channel: null, openedAt: null };
    connection = current;

    try {
      await lastClosing;
      // Uses the session of whoever is signed in now.
      await supabase.realtime.setAuth();
      if (connection !== current) return;

      current.channel = supabase.channel(`notifications:${userId}`, {
        config: { private: true },
      });
      current.channel
        .on("broadcast", { event: "new" }, handleNews)
        .subscribe((status) => handleStatus(current, status));
    } catch (error) {
      handleStatus(current, error.message);
    }
  }

  function handleStatus(current, status) {
    if (connection !== current) return;

    if (status === "SUBSCRIBED") {
      current.openedAt = Date.now();
      // Something may have come before the connection was ready.
      handleNews();
      return;
    }

    if (current.openedAt && Date.now() - current.openedAt > STABLE_AFTER) failures = 0;
    disconnect();
    if (failures < RETRY_DELAYS.length) {
      retryTimer = setTimeout(connect, RETRY_DELAYS[failures]);
      failures += 1;
    }
  }

  // Also stops the tries that Supabase's own code would make without an end.
  function disconnect() {
    clearTimeout(retryTimer);
    const channel = connection?.channel;
    connection = null;
    if (channel) lastClosing = supabase.removeChannel(channel);
  }

  function catchUp() {
    if (document.hidden) return;
    onChange();
    failures = 0;
    if (!connection) connect();
  }

  const otherTabs = new BroadcastChannel(TABS_CHANNEL);
  otherTabs.addEventListener("message", handleNews);
  document.addEventListener("visibilitychange", catchUp);
  window.addEventListener("online", catchUp);
  catchUp();

  return () => {
    otherTabs.close();
    document.removeEventListener("visibilitychange", catchUp);
    window.removeEventListener("online", catchUp);
    disconnect();
  };
}

// Makes every open tab of this browser load the notifications again, also this one.
export function tellEveryTab() {
  const tabs = new BroadcastChannel(TABS_CHANNEL);
  tabs.postMessage("changed");
  tabs.close();
}
