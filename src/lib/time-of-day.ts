export type DayPhase = "day" | "sunset" | "night";

/** Ordered bottom-to-top to match the stacked background layers on /login. */
export const DAY_PHASES: readonly DayPhase[] = ["day", "sunset", "night"];

const DAY_START = 6 * 60 + 30; // 06:30
const SUNSET_START = 17 * 60 + 30; // 17:30
const NIGHT_START = 19 * 60; // 19:00

export function dayPhaseAt(date: Date): DayPhase {
  const m = date.getHours() * 60 + date.getMinutes();
  if (m >= DAY_START && m < SUNSET_START) return "day";
  if (m >= SUNSET_START && m < NIGHT_START) return "sunset";
  return "night";
}

export function msUntilNextPhase(date: Date): number {
  const y = date.getFullYear();
  const mo = date.getMonth();
  const d = date.getDate();
  const now = date.getTime();
  // Calendar construction avoids fixed 86_400_000 ms drift across DST transitions.
  const boundaries = [
    new Date(y, mo, d, 6, 30, 0, 0),
    new Date(y, mo, d, 17, 30, 0, 0),
    new Date(y, mo, d, 19, 0, 0, 0),
    new Date(y, mo, d + 1, 6, 30, 0, 0),
  ];
  for (const next of boundaries) {
    if (next.getTime() > now) {
      return next.getTime() - now;
    }
  }
  return 1;
}
