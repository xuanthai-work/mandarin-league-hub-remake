/**
 * Task Streak (Quy chế đánh giá đóng góp TML v2.0 / v2.1, Điều 2.2) — pure mirror of
 * `supabase/migrations/0093_task_streak_bonus.sql`. The database is the only writer of
 * `members.task_streak` through `review_task()`; these helpers exist so the tasks board and
 * the contributions page (TASK-GE-251 / TASK-GE-252) can preview the same numbers.
 *
 * Rules, in the order `review_task()` applies them:
 *  - leaders take no part in streaks or bonus points;
 *  - a late report — or a due date extended after it had already passed — resets the streak;
 *  - no due date, a rewritten task, or a zero-point task keeps the streak and pays no bonus;
 *  - anything else bumps the streak by one and pays the tier percentage of that task's points.
 *
 * Days are compared on the Vietnam calendar against the day the member reported, so a late
 * review never costs the member a streak. Keep `TASK_STREAK_TIERS` and the SQL helpers
 * `_task_streak_bonus_pct()` / `_task_streak_bonus_points()` in step.
 */

/** Bonus percentage tiers, highest first. A ceiling of +50% from a 10-task streak. */
export const TASK_STREAK_TIERS = [
  { min: 10, pct: 50 },
  { min: 7, pct: 30 },
  { min: 5, pct: 20 },
  { min: 3, pct: 10 },
] as const;

/** Ascending milestones, used for "còn 2 nhiệm vụ nữa tới +20%" hints. */
const STREAK_LADDER: readonly { min: number; pct: number }[] = [...TASK_STREAK_TIERS].reverse();

/** Maximum bonus percentage from a streak (top tier). */
export const TASK_STREAK_CEILING_PCT = TASK_STREAK_TIERS[0].pct;

/** Human-readable tier ladder built from `TASK_STREAK_TIERS`, e.g. "3→+10% · 5→+20% · 7→+30% · ≥10→+50%". */
export function streakLadderText(): string {
  return STREAK_LADDER.map(
    (tier, i) => `${i === STREAK_LADDER.length - 1 ? "≥" : ""}${tier.min}→+${tier.pct}%`,
  ).join(" · ");
}

export type TaskStreakOutcome =
  "increment" | "reset" | "keep_revised" | "no_deadline" | "zero_points" | "leader";

export type TaskStreakEvaluation = {
  outcome: TaskStreakOutcome;
  /** Streak after this task is approved (0 when it broke, unchanged when it was kept). */
  nextStreak: number;
  bonusPct: number;
  bonusPoints: number;
};

export type TaskStreakInput = {
  currentStreak: number;
  dueOn: string | null;
  submittedAt: string | Date | null | undefined;
  revisionCount: number;
  basePoints: number;
  overdueExtended?: boolean;
  isLeader?: boolean;
  now?: Date;
};

const asCount = (value: number) => (Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0);

/** Streak → bonus percentage (1–2 → 0, 3–4 → 10, 5–6 → 20, 7–9 → 30, >= 10 → 50). */
export function streakBonusPct(streak: number): number {
  const s = asCount(streak);
  return TASK_STREAK_TIERS.find((tier) => s >= tier.min)?.pct ?? 0;
}

/**
 * Bonus points for one task. `::numeric` in SQL and `Math.round` here both round half away
 * from zero, so 5đ × 50% = 2.5 → +3đ (the Quy chế table) and a 5đ task at +10% still earns
 * the minimum +1đ. Anything without a positive base or percentage earns nothing.
 */
export function streakBonusPoints(basePoints: number, pct: number): number {
  if (!Number.isFinite(basePoints) || basePoints <= 0) return 0;
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  return Math.max(1, Math.round((basePoints * pct) / 100));
}

/** Next streak milestone above `streak`, or null once the +50% ceiling is reached. */
export function nextStreakTier(
  streak: number,
): { target: number; pct: number; remaining: number } | null {
  const s = asCount(streak);
  const next = STREAK_LADDER.find((tier) => tier.min > s);
  return next ? { target: next.min, pct: next.pct, remaining: next.min - s } : null;
}

const VN_DAY = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Ho_Chi_Minh",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * Calendar day (`YYYY-MM-DD`) of a timestamp on the Vietnam calendar, the same form Postgres
 * stores in `date` columns. Returns null for a missing or unparseable value.
 */
export function vnCalendarDay(timestamp: string | Date | null | undefined): string | null {
  if (!timestamp) return null;
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return VN_DAY.format(date);
}

/** What approving this task would do to the member's streak, without touching the database. */
export function evaluateTaskStreak(input: TaskStreakInput): TaskStreakEvaluation {
  const currentStreak = asCount(input.currentStreak);
  const keep = (outcome: TaskStreakOutcome): TaskStreakEvaluation => ({
    outcome,
    nextStreak: currentStreak,
    bonusPct: 0,
    bonusPoints: 0,
  });

  if (input.isLeader) return { outcome: "leader", nextStreak: 0, bonusPct: 0, bonusPoints: 0 };

  const dueOn = input.dueOn?.trim() ? input.dueOn.trim() : null;
  const submittedDay = vnCalendarDay(input.submittedAt ?? input.now ?? new Date());
  // A late report breaks the streak; `overdue_extended` freezes an extension granted too late,
  // so moving (or clearing) the deadline afterwards cannot rescue it.
  if (input.overdueExtended || (dueOn !== null && submittedDay !== null && submittedDay > dueOn))
    return { outcome: "reset", nextStreak: 0, bonusPct: 0, bonusPoints: 0 };

  if (dueOn === null) return keep("no_deadline");
  if (asCount(input.revisionCount) > 0) return keep("keep_revised");

  const basePoints = Number.isFinite(input.basePoints) ? input.basePoints : 0;
  if (basePoints <= 0) return keep("zero_points");

  const nextStreak = currentStreak + 1;
  const bonusPct = streakBonusPct(nextStreak);
  return {
    outcome: "increment",
    nextStreak,
    bonusPct,
    bonusPoints: streakBonusPoints(basePoints, bonusPct),
  };
}
