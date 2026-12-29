import { useEffect, useState } from "react";

// Counts down to zero in seconds. Returns the seconds left and a function that
// starts it again.
export function useCountdown(initialSeconds) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [run, setRun] = useState({ seconds: initialSeconds });

  useEffect(() => {
    if (run.seconds <= 0) return;

    // Uses the clock, because browsers slow timers down in background tabs.
    const endsAt = Date.now() + run.seconds * 1000;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) clearInterval(timer);
    }, 1000);

    return () => clearInterval(timer);
  }, [run]);

  function start(seconds) {
    setSecondsLeft(seconds);
    setRun({ seconds });
  }

  return [secondsLeft, start];
}
