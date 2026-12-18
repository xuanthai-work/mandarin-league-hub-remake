import { describe, expect, it } from "vitest";
import { accessLabel, groupHasBadge, navGroupsFor } from "./admin-nav";

describe("accessLabel", () => {
  it("shows the admin flag first", () => {
    expect(accessLabel(true, "Thành viên")).toBe("Quản trị viên");
  });

  it("shows the real position otherwise", () => {
    expect(accessLabel(false, "Trưởng Ban")).toBe("Trưởng Ban");
  });

  it("falls back to Thành viên for a blank or missing position", () => {
    expect(accessLabel(false, "  ")).toBe("Thành viên");
    expect(accessLabel(false, null)).toBe("Thành viên");
  });
});

describe("groupHasBadge", () => {
  const groups = navGroupsFor("all");
  const hr = groups.find((g) => g.title === "Nhân sự & Tổ chức")!;

  it("is true when any child section in the group is waiting", () => {
    expect(groupHasBadge(hr, { tasks: 2 })).toBe(true);
    expect(groupHasBadge(hr, { candidates: 1, courses: 0 })).toBe(true);
  });

  it("ignores badges on sections outside the group and zero counts", () => {
    expect(groupHasBadge(hr, {})).toBe(false);
    expect(groupHasBadge(hr, { tasks: 0 })).toBe(false);
    expect(groupHasBadge(hr, { feedback: 4 })).toBe(false);
  });
});
