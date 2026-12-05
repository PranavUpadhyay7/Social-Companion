"use client";

import { useEffect } from "react";

// Runs `task` now and then every `interval` ms, one run at a time. Nothing is
// requested while the tab is hidden; it catches up as soon as the tab returns.
export function usePolling(task, interval, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    let stopped = false;
    let running = false;
    let timer;

    const tick = async () => {
      if (stopped || running) return;
      window.clearTimeout(timer);
      if (!document.hidden) {
        running = true;
        try {
          await task();
        } catch {
          // A failed check is retried on the next tick.
        }
        running = false;
      }
      if (!stopped) timer = window.setTimeout(tick, interval);
    };

    const onVisibility = () => {
      if (!document.hidden) tick();
    };

    document.addEventListener("visibilitychange", onVisibility);
    tick();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [task, interval, enabled]);
}
