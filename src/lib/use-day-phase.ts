import { useEffect, useState } from "react";
import { dayPhaseAt, msUntilNextPhase, type DayPhase } from "@/lib/time-of-day";

function parseThemeParam(search: string): DayPhase | null {
  const value = new URLSearchParams(search).get("theme");
  if (value === "dawn" || value === "day" || value === "sunset" || value === "night") {
    return value;
  }
  return null;
}

export function useDayPhase(): { phase: DayPhase | null; settled: boolean } {
  const [phase, setPhase] = useState<DayPhase | null>(null);
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    const override = parseThemeParam(window.location.search);
    if (override) {
      setPhase(override);
      return;
    }

    let timer: ReturnType<typeof setTimeout> | undefined;
    const sync = () => {
      const now = new Date();
      setPhase(dayPhaseAt(now));
      clearTimeout(timer);
      timer = setTimeout(sync, msUntilNextPhase(now) + 100);
    };

    const onVisibility = () => {
      if (document.visibilityState === "visible") sync();
    };

    sync();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (!phase || settled) return;
    let raf1 = 0;
    let raf2 = 0;
    // Wait two animation frames so the initial phase paints without a cross-fade.
    raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setSettled(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [phase, settled]);

  return { phase, settled };
}
