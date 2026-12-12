import { useEffect, useState } from "react";
import { nextVietnamMidnight, todayISO } from "@/lib/recruitment";

/**
 * Today on the Vietnam calendar, refreshed at midnight so a countdown and the
 * application form switch state without a page reload. A one-minute interval is
 * kept as a fallback for tabs that slept through the timeout.
 */
export function useVietnamToday(): string {
  const [today, setToday] = useState(todayISO);
  useEffect(() => {
    let timeout = 0;
    const schedule = () => {
      const now = new Date();
      const wait = nextVietnamMidnight(now).getTime() - now.getTime();
      timeout = window.setTimeout(
        () => {
          setToday(todayISO());
          schedule();
        },
        Math.max(1_000, wait + 1_000),
      );
    };
    schedule();
    const interval = window.setInterval(() => setToday(todayISO()), 60_000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, []);
  return today;
}
