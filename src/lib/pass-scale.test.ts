import { describe, expect, it } from "vitest";
import { VERTICAL_PASS_HEIGHT, VERTICAL_PASS_WIDTH, verticalPassScale } from "./pass-scale";

describe("verticalPassScale", () => {
  it("fits the vertical pass within available height at 1366x650, 1920x950, 390x740, and 360x640", () => {
    const cases = [
      { availW: 1334, availH: 540 }, // 1366x650 after header/toggle (~110px)
      { availW: 1888, availH: 840 }, // 1920x950
      { availW: 358, availH: 630 }, // 390x740
      { availW: 328, availH: 530 }, // 360x640
    ];
    for (const { availW, availH } of cases) {
      const scale = verticalPassScale(availW, availH);
      expect(VERTICAL_PASS_WIDTH * scale).toBeLessThanOrEqual(availW + 0.01);
      expect(VERTICAL_PASS_HEIGHT * scale).toBeLessThanOrEqual(availH + 0.01);
    }
  });

  it("clamps height scale at floor 0.7 on very short viewports", () => {
    expect(verticalPassScale(1000, 200)).toBeCloseTo(0.7, 5);
  });

  it("clamps height scale at ceiling 1.1 on tall wide viewports", () => {
    expect(verticalPassScale(1200, 1200)).toBeCloseTo(1.1, 5);
  });

  it("limits scale by available width when width is narrower than height-based scale", () => {
    expect(verticalPassScale(320, 900)).toBeCloseTo(320 / VERTICAL_PASS_WIDTH, 5);
  });
});
