import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { StreakFlame, StreakPill, streakVisualTier } from "./StreakFlame";

describe("streakVisualTier", () => {
  it.each([
    [0, "cold", 0],
    [1, "spark", 0],
    [2, "spark", 0],
    [3, "orange", 10],
    [4, "orange", 10],
    [5, "crimson", 20],
    [6, "crimson", 20],
    [7, "violet", 30],
    [9, "violet", 30],
    [10, "electric", 50],
    [25, "electric", 50],
  ])("streak %i → %s (+%i%%)", (streak, key, pct) => {
    const tier = streakVisualTier(streak);
    expect(tier.key).toBe(key);
    // The flame colour must always agree with the bonus the member actually earns.
    expect(tier.pct).toBe(pct);
  });

  it("treats negative and broken streaks as ash", () => {
    for (const value of [-1, -12, Number.NaN, Number.POSITIVE_INFINITY]) {
      const tier = streakVisualTier(value);
      expect(tier.key).toBe("cold");
      expect(tier.pct).toBe(0);
      expect(tier.shell).toEqual([]);
    }
  });

  it("carries a distinct tone for every tier so no two streaks look alike", () => {
    const sample = [0, 1, 3, 5, 7, 10];
    const keys = sample.map((streak) => streakVisualTier(streak).key);
    expect(new Set(keys).size).toBe(6);
    const pills = sample.map((streak) => streakVisualTier(streak).pillClass);
    expect(new Set(pills).size).toBe(6);
  });

  it("keeps the glow off below the violet tier", () => {
    expect(streakVisualTier(0).glowClass).toBe("");
    expect(streakVisualTier(2).glowClass).toBe("");
    expect(streakVisualTier(4).glowClass).toBe("");
    expect(streakVisualTier(6).glowClass).toBe("");
    expect(streakVisualTier(7).glowClass).not.toBe("");
    expect(streakVisualTier(10).glowClass).not.toBe("");
  });
});

describe("StreakFlame", () => {
  it("draws a gradient shell and a bright core on every lit tier", () => {
    const { container } = render(
      <div>
        <StreakFlame streak={3} />
        <StreakFlame streak={10} />
      </div>,
    );
    const gradients = container.querySelectorAll("linearGradient");
    expect(gradients).toHaveLength(2);
    // Two paths per flame: the shell plus the core inside its hole.
    expect(container.querySelectorAll("path")).toHaveLength(4);
  });

  it("gives every flame its own gradient id so many cards can share a screen", () => {
    const { container } = render(
      <div>
        <StreakFlame streak={5} />
        <StreakFlame streak={5} />
        <StreakPill streak={5} />
      </div>,
    );
    const ids = [...container.querySelectorAll("linearGradient")].map((node) => node.id);
    expect(ids.length).toBe(3);
    expect(new Set(ids).size).toBe(3);
    for (const id of ids) expect(id).not.toContain(":");
  });

  it("renders the unlit streak as an outline without a gradient", () => {
    const { container } = render(<StreakFlame streak={0} />);
    expect(container.querySelectorAll("linearGradient")).toHaveLength(0);
    const paths = container.querySelectorAll("path");
    expect(paths).toHaveLength(1);
    expect(paths[0]!.getAttribute("fill")).toBe("none");
    expect(paths[0]!.getAttribute("stroke")).toBe("currentColor");
  });

  it("describes the streak to screen readers unless it is decorative", () => {
    const { container, getByRole } = render(<StreakFlame streak={4} />);
    expect(getByRole("img")).toHaveAccessibleName("Chuỗi nhiệm vụ: 4 (Bùng cháy)");
    expect(container.querySelector("svg")).toHaveAttribute("width", "20");

    const { container: hidden } = render(<StreakFlame streak={4} decorative />);
    expect(hidden.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
});

describe("StreakPill", () => {
  it("shows the streak count and the shared tier tone", () => {
    const { container } = render(<StreakPill streak={7} />);
    const pill = container.firstElementChild!;
    expect(pill.textContent).toContain("x7");
    expect(pill.className).toContain("text-fuchsia-800");
    expect(pill.getAttribute("title")).toContain("+30%");
  });

  it("accepts a custom label for chips that already show the count elsewhere", () => {
    const { container } = render(<StreakPill streak={10} label="+3đ" />);
    expect(container.firstElementChild!.textContent).toContain("+3đ");
  });
});
