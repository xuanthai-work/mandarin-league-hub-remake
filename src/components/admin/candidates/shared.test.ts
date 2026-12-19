import { describe, expect, it } from "vitest";
import { hasAnyStatus, matchesStatusAndDept, wishStatus, type CandidateListItem } from "./shared";

function makeApp(overrides: Partial<CandidateListItem> = {}): CandidateListItem {
  return {
    id: "app-1",
    code: "HS-001",
    period_id: "p-1",
    full_name: "Nguyễn Văn A",
    email: "a@example.com",
    phone: "0900000000",
    date_of_birth: "2002-05-01",
    organization: "ULIS",
    facebook_url: "",
    chinese_level: "HSK 4",
    hsk_level: "HSK 4",
    intro: "",
    choices: [
      { position_id: "pos-1", department: "comms", position: "Thành viên" },
      { position_id: "pos-2", department: "academic", position: "Thành viên" },
    ],
    answers: {},
    cv_path: null,
    status: "reviewing",
    created_at: "2026-10-01T00:00:00Z",
    ...overrides,
  };
}

describe("wishStatus", () => {
  it("returns status for the requested rank or undefined when absent", () => {
    const withWishes = makeApp({
      application_wishes: [
        { rank: 1, status: "approved" },
        { rank: 2, status: "submitted" },
      ],
    });
    expect(wishStatus(withWishes, 1)).toBe("approved");
    expect(wishStatus(withWishes, 2)).toBe("submitted");
    expect(wishStatus(withWishes, 3)).toBeUndefined();
    expect(wishStatus(makeApp(), 1)).toBeUndefined();
  });
});

describe("hasAnyStatus", () => {
  it("checks wish statuses when application_wishes is present", () => {
    const app = makeApp({
      status: "reviewing",
      application_wishes: [
        { rank: 1, status: "approved" },
        { rank: 2, status: "submitted" },
      ],
    });
    expect(hasAnyStatus(app, ["submitted", "needs_info"])).toBe(true);
    expect(hasAnyStatus(app, ["interview"])).toBe(false);
  });

  it("falls back to app.status when wish data is absent or empty", () => {
    expect(hasAnyStatus(makeApp({ status: "submitted" }), ["submitted", "needs_info"])).toBe(true);
    expect(
      hasAnyStatus(makeApp({ status: "interview", application_wishes: [] }), ["interview"]),
    ).toBe(true);
    expect(hasAnyStatus(makeApp({ status: "reviewing" }), ["submitted"])).toBe(false);
  });
});

describe("matchesStatusAndDept", () => {
  const mixedApp = makeApp({
    status: "reviewing",
    application_wishes: [
      { rank: 1, status: "approved" },
      { rank: 2, status: "rejected" },
    ],
  });

  it("returns true when neither status nor dept filter is set", () => {
    expect(matchesStatusAndDept(mixedApp, "", "")).toBe(true);
  });

  it("filters by department alone using choices", () => {
    expect(matchesStatusAndDept(mixedApp, "", "comms")).toBe(true);
    expect(matchesStatusAndDept(mixedApp, "", "academic")).toBe(true);
    expect(matchesStatusAndDept(mixedApp, "", "hr")).toBe(false);
  });

  it("filters by status alone using wish statuses when present, otherwise app.status", () => {
    expect(matchesStatusAndDept(mixedApp, "approved", "")).toBe(true);
    expect(matchesStatusAndDept(mixedApp, "rejected", "")).toBe(true);
    expect(matchesStatusAndDept(mixedApp, "reviewing", "")).toBe(false);

    const viewOnly = makeApp({ status: "submitted" });
    expect(matchesStatusAndDept(viewOnly, "submitted", "")).toBe(true);
    expect(matchesStatusAndDept(viewOnly, "approved", "")).toBe(false);
  });

  it("requires the same wish to match both dept and status when wish data exists", () => {
    expect(matchesStatusAndDept(mixedApp, "rejected", "comms")).toBe(false);
    expect(matchesStatusAndDept(mixedApp, "approved", "comms")).toBe(true);
    expect(matchesStatusAndDept(mixedApp, "rejected", "academic")).toBe(true);
    expect(matchesStatusAndDept(mixedApp, "approved", "academic")).toBe(false);
  });

  it("falls back to choices + app.status for both filters when wish data is missing", () => {
    const viewOnly = makeApp({ status: "rejected" });
    expect(matchesStatusAndDept(viewOnly, "rejected", "comms")).toBe(true);
    expect(matchesStatusAndDept(viewOnly, "approved", "comms")).toBe(false);
    expect(matchesStatusAndDept(viewOnly, "rejected", "hr")).toBe(false);
  });
});
