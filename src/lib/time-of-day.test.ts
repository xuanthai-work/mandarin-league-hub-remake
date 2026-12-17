import { describe, expect, it } from "vitest";
import { dayPhaseAt, msUntilNextPhase } from "./time-of-day";

const local = (h: number, m: number, s = 0) => new Date(2026, 11, 17, h, m, s, 0);

describe("time-of-day", () => {
  it("transitions night -> dawn at 05:00 local", () => {
    expect(dayPhaseAt(local(4, 59))).toBe("night");
    expect(dayPhaseAt(local(5, 0))).toBe("dawn");
  });

  it("transitions dawn -> day at 06:30 local", () => {
    expect(dayPhaseAt(local(6, 29))).toBe("dawn");
    expect(dayPhaseAt(local(6, 30))).toBe("day");
  });

  it("transitions day -> sunset at 17:30 local", () => {
    expect(dayPhaseAt(local(17, 29))).toBe("day");
    expect(dayPhaseAt(local(17, 30))).toBe("sunset");
  });

  it("transitions sunset -> night at 19:00 local", () => {
    expect(dayPhaseAt(local(18, 59))).toBe("sunset");
    expect(dayPhaseAt(local(19, 0))).toBe("night");
  });

  it("handles midnight and midday", () => {
    expect(dayPhaseAt(local(0, 0))).toBe("night");
    expect(dayPhaseAt(local(12, 0))).toBe("day");
  });

  it("computes msUntilNextPhase > 0 up to the next local boundary", () => {
    expect(msUntilNextPhase(local(4, 59, 30))).toBe(30_000);
    expect(msUntilNextPhase(local(6, 29, 0))).toBe(60_000);
    expect(msUntilNextPhase(local(17, 29, 0))).toBe(60_000);

    const evening = local(19, 0, 0);
    const nextDawn = new Date(2026, 11, 18, 5, 0, 0, 0);
    if (evening.getTimezoneOffset() === nextDawn.getTimezoneOffset()) {
      expect(msUntilNextPhase(evening)).toBe(36_000_000);
    }

    const lateNight = local(23, 59, 59);
    expect(msUntilNextPhase(lateNight)).toBe(nextDawn.getTime() - lateNight.getTime());
    expect(msUntilNextPhase(lateNight)).toBeGreaterThan(0);
  });
});
