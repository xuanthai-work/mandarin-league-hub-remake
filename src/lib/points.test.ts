import { describe, expect, it } from "vitest";
import { getMemberCardTone, POINT_KIND, TIERS, tierOf } from "./points";

it("includes the streak bonus ledger label", () => {
  expect(POINT_KIND["streak"]).toBe("Thưởng chuỗi");
});

it("tier thresholds 0/100/200/350/500/700/1000", () => {
  const cases: [number, string][] = [
    [0, "Tập sự"],
    [99, "Tập sự"],
    [100, "Chính thức"],
    [199, "Chính thức"],
    [200, "Tích cực"],
    [349, "Tích cực"],
    [350, "Nòng cốt"],
    [499, "Nòng cốt"],
    [500, "Xuất sắc"],
    [699, "Xuất sắc"],
    [700, "Ưu tú"],
    [999, "Ưu tú"],
    [1000, "Danh dự"],
    [5000, "Danh dự"],
  ];
  for (const [p, l] of cases) expect(tierOf(p).label).toBe(l);
});

it("tiers follow the real stored points, founders included", () => {
  expect(tierOf(0).key).toBe("bronze");
  expect(tierOf(400).key).toBe("gold");
  expect(tierOf(1000).key).toBe("honor");
});

describe("getMemberCardTone", () => {
  it("leaders keep the obsidian card", () => {
    expect(getMemberCardTone(true, "green")).toBe("black");
  });
  it("everyone else shows their tier tone", () => {
    expect(getMemberCardTone(false, "purple")).toBe("purple");
  });
});

describe("tier palette", () => {
  it("maps each tier to its new colour", () => {
    const palette = Object.fromEntries(TIERS.map((t) => [t.key, [t.className, t.tone]]));
    expect(palette).toEqual({
      honor: ["tier-wine", "wine"],
      platinum: ["tier-carnelian", "carnelian"],
      excellent: ["tier-pink", "pink"],
      gold: ["tier-purple", "purple"],
      silver: ["tier-blue", "blue"],
      official: ["tier-green", "green"],
      bronze: ["tier-bronze", "bronze"],
    });
  });
});
