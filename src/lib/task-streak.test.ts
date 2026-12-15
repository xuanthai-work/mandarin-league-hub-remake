import { describe, expect, it } from "vitest";
import {
  TASK_STREAK_TIERS,
  evaluateTaskStreak,
  nextStreakTier,
  streakBonusPct,
  streakBonusPoints,
  vnCalendarDay,
} from "./task-streak";

describe("TASK_STREAK_TIERS", () => {
  it("is the Quy chế ladder, highest tier first", () => {
    expect(TASK_STREAK_TIERS).toEqual([
      { min: 10, pct: 50 },
      { min: 7, pct: 30 },
      { min: 5, pct: 20 },
      { min: 3, pct: 10 },
    ]);
  });
});

describe("streakBonusPct", () => {
  it.each([
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 10],
    [4, 10],
    [5, 20],
    [6, 20],
    [7, 30],
    [8, 30],
    [9, 30],
    [10, 50],
    [12, 50],
    [15, 50],
  ])("streak %i → +%i%%", (streak, pct) => {
    expect(streakBonusPct(streak)).toBe(pct);
  });

  it("treats invalid streaks as zero", () => {
    expect(streakBonusPct(-4)).toBe(0);
    expect(streakBonusPct(Number.NaN)).toBe(0);
    expect(streakBonusPct(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("streakBonusPoints", () => {
  // The Quy chế conversion table: 5đ / 10đ / 20đ at every tier.
  it.each([
    [5, 10, 1],
    [5, 20, 1],
    [5, 30, 2],
    [5, 50, 3],
    [10, 10, 1],
    [10, 20, 2],
    [10, 30, 3],
    [10, 50, 5],
    [20, 10, 2],
    [20, 20, 4],
    [20, 30, 6],
    [20, 50, 10],
  ])("%iđ × %i%% → +%iđ", (base, pct, expected) => {
    expect(streakBonusPoints(base, pct)).toBe(expected);
  });

  it("rounds halves away from zero like Postgres numeric round", () => {
    expect(streakBonusPoints(5, 50)).toBe(3); // 2.5 → 3, never 2
    expect(streakBonusPoints(5, 30)).toBe(2); // 1.5 → 2
    expect(streakBonusPoints(5, 10)).toBe(1); // 0.5 → 1, the minimum +1đ
  });

  it("pays nothing without positive points or percentage", () => {
    expect(streakBonusPoints(0, 50)).toBe(0);
    expect(streakBonusPoints(0, 10)).toBe(0);
    expect(streakBonusPoints(10, 0)).toBe(0);
    expect(streakBonusPoints(-5, 50)).toBe(0);
    expect(streakBonusPoints(Number.NaN, 50)).toBe(0);
  });
});

describe("nextStreakTier", () => {
  it.each([
    [0, { target: 3, pct: 10, remaining: 3 }],
    [1, { target: 3, pct: 10, remaining: 2 }],
    [2, { target: 3, pct: 10, remaining: 1 }],
    [3, { target: 5, pct: 20, remaining: 2 }],
    [4, { target: 5, pct: 20, remaining: 1 }],
    [5, { target: 7, pct: 30, remaining: 2 }],
    [6, { target: 7, pct: 30, remaining: 1 }],
    [7, { target: 10, pct: 50, remaining: 3 }],
    [9, { target: 10, pct: 50, remaining: 1 }],
  ])("streak %i → %o", (streak, expected) => {
    expect(nextStreakTier(streak)).toEqual(expected);
  });

  it("stops at the +50% ceiling", () => {
    expect(nextStreakTier(10)).toBeNull();
    expect(nextStreakTier(12)).toBeNull();
  });
});

describe("vnCalendarDay", () => {
  it("reads the day on the Vietnam calendar (UTC+7)", () => {
    expect(vnCalendarDay("2026-12-07T16:59:59Z")).toBe("2026-12-07");
    expect(vnCalendarDay("2026-12-07T17:00:00Z")).toBe("2026-12-08");
    expect(vnCalendarDay("2026-12-07T00:00:00Z")).toBe("2026-12-07");
    expect(vnCalendarDay("2026-12-31T17:30:00Z")).toBe("2027-01-01");
  });

  it("accepts Date values and returns null for missing or invalid ones", () => {
    expect(vnCalendarDay(new Date("2026-12-07T17:00:00Z"))).toBe("2026-12-08");
    expect(vnCalendarDay(null)).toBeNull();
    expect(vnCalendarDay(undefined)).toBeNull();
    expect(vnCalendarDay("")).toBeNull();
    expect(vnCalendarDay("not-a-date")).toBeNull();
  });
});

describe("evaluateTaskStreak", () => {
  const base = {
    currentStreak: 4,
    dueOn: "2026-12-10",
    submittedAt: "2026-12-09T03:00:00Z",
    revisionCount: 0,
    basePoints: 10,
  };

  it("increments an on-time first-try task and pays the new tier", () => {
    expect(evaluateTaskStreak(base)).toEqual({
      outcome: "increment",
      nextStreak: 5,
      bonusPct: 20,
      bonusPoints: 2,
    });
  });

  it("uses the Vietnam calendar day of the report, not UTC", () => {
    // 23:59:59 on the due date in Vietnam is still on time.
    expect(evaluateTaskStreak({ ...base, submittedAt: "2026-12-10T16:59:59Z" }).outcome).toBe(
      "increment",
    );
    // One second later it is already the next day in Vietnam: late.
    expect(evaluateTaskStreak({ ...base, submittedAt: "2026-12-10T17:00:00Z" }).outcome).toBe(
      "reset",
    );
  });

  it("falls back to `now` when the task was never reported", () => {
    expect(
      evaluateTaskStreak({ ...base, submittedAt: null, now: new Date("2026-12-09T05:00:00Z") })
        .outcome,
    ).toBe("increment");
    expect(
      evaluateTaskStreak({ ...base, submittedAt: null, now: new Date("2026-12-11T05:00:00Z") })
        .outcome,
    ).toBe("reset");
  });

  it("resets the streak on a late report", () => {
    expect(
      evaluateTaskStreak({ ...base, currentStreak: 7, submittedAt: "2026-12-11T03:00:00Z" }),
    ).toEqual({ outcome: "reset", nextStreak: 0, bonusPct: 0, bonusPoints: 0 });
  });

  it("resets when the deadline was extended after it had passed", () => {
    // A due date moved into the future (or cleared) after the old one expired is frozen.
    expect(
      evaluateTaskStreak({ ...base, dueOn: "2026-12-30", overdueExtended: true, currentStreak: 9 }),
    ).toEqual({ outcome: "reset", nextStreak: 0, bonusPct: 0, bonusPoints: 0 });
    expect(evaluateTaskStreak({ ...base, dueOn: null, overdueExtended: true })).toEqual({
      outcome: "reset",
      nextStreak: 0,
      bonusPct: 0,
      bonusPoints: 0,
    });
  });

  it("keeps the streak without a bonus when the task has no deadline", () => {
    expect(evaluateTaskStreak({ ...base, dueOn: null })).toEqual({
      outcome: "no_deadline",
      nextStreak: 4,
      bonusPct: 0,
      bonusPoints: 0,
    });
  });

  it("keeps the streak without a bonus after a rewrite", () => {
    expect(evaluateTaskStreak({ ...base, revisionCount: 1 })).toEqual({
      outcome: "keep_revised",
      nextStreak: 4,
      bonusPct: 0,
      bonusPoints: 0,
    });
  });

  it("resets a rewritten task that was also reported late", () => {
    // Being late outranks the revision rule.
    expect(
      evaluateTaskStreak({ ...base, revisionCount: 2, submittedAt: "2026-12-12T03:00:00Z" })
        .outcome,
    ).toBe("reset");
  });

  it("keeps the streak without a bonus on a zero-point task", () => {
    expect(evaluateTaskStreak({ ...base, basePoints: 0 })).toEqual({
      outcome: "zero_points",
      nextStreak: 4,
      bonusPct: 0,
      bonusPoints: 0,
    });
  });

  it("takes no part for leaders, even on time", () => {
    expect(evaluateTaskStreak({ ...base, isLeader: true })).toEqual({
      outcome: "leader",
      nextStreak: 0,
      bonusPct: 0,
      bonusPoints: 0,
    });
    expect(
      evaluateTaskStreak({ ...base, isLeader: true, submittedAt: "2026-12-20T03:00:00Z" }),
    ).toEqual({ outcome: "leader", nextStreak: 0, bonusPct: 0, bonusPoints: 0 });
  });

  it("normalises a broken streak counter instead of going negative", () => {
    expect(evaluateTaskStreak({ ...base, currentStreak: -3 })).toEqual({
      outcome: "increment",
      nextStreak: 1,
      bonusPct: 0,
      bonusPoints: 0,
    });
  });

  it("pays the +50% ceiling from the tenth task on", () => {
    expect(evaluateTaskStreak({ ...base, currentStreak: 9, basePoints: 20 })).toEqual({
      outcome: "increment",
      nextStreak: 10,
      bonusPct: 50,
      bonusPoints: 10,
    });
  });
});
