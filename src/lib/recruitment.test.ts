import { describe, expect, it } from "vitest";
import {
  admissionWish,
  calendarDaysBetween,
  daysUntilPeriodStart,
  findOverlappingPeriod,
  isDefaultPosition,
  isPubliclyVisiblePeriod,
  nextVietnamMidnight,
  periodAcceptsApplications,
  periodAdminLabel,
  periodState,
  periodStateLabel,
  publicRecruitmentState,
  removePositionFromTopicString,
  todayISO,
  vietnamTodayISO,
  type PublicPeriod,
} from "./recruitment";

describe("isDefaultPosition", () => {
  it("recognises the fixed positions of a department", () => {
    expect(isDefaultPosition("design", "Thành viên")).toBe(true);
    expect(isDefaultPosition("design", "Phó Ban")).toBe(true);
    expect(isDefaultPosition("design", "Trưởng Ban")).toBe(true);
    expect(isDefaultPosition("design", "Cố vấn chuyên môn")).toBe(true);
    expect(isDefaultPosition("executive", "Thư ký")).toBe(true);
    expect(isDefaultPosition("executive", "Co-founder")).toBe(true);
  });

  it("treats ad-hoc titles as custom positions", () => {
    expect(isDefaultPosition("design", "Tester")).toBe(false);
    expect(isDefaultPosition("design", "Designer")).toBe(false);
    expect(isDefaultPosition("executive", "Thành viên")).toBe(false);
    expect(isDefaultPosition(null, "Trưởng nhóm Frontend")).toBe(false);
    expect(isDefaultPosition(undefined, "Trưởng Ban")).toBe(true);
  });
});

describe("removePositionFromTopicString", () => {
  it("drops one position and keeps the rest in order", () => {
    expect(removePositionFromTopicString("Trưởng Ban, Tester, Thành viên", "Tester")).toBe(
      "Trưởng Ban, Thành viên",
    );
    expect(removePositionFromTopicString("Tester, Designer", "Tester")).toBe("Designer");
  });

  it("keeps the value untouched when the position is not there", () => {
    expect(removePositionFromTopicString("Thành viên, Phó Ban", "Tester")).toBe(
      "Thành viên, Phó Ban",
    );
  });

  it("returns null when nothing is left", () => {
    expect(removePositionFromTopicString("Tester", "Tester")).toBeNull();
    expect(removePositionFromTopicString("", "Tester")).toBeNull();
    expect(removePositionFromTopicString(null, "Tester")).toBeNull();
    expect(removePositionFromTopicString(undefined, "Tester")).toBeNull();
  });
});

const period = (status: string, starts_on: string, ends_on: string, id = "p1") => ({
  id,
  status,
  starts_on,
  ends_on,
});

describe("periodState", () => {
  it("keeps the stored state for unpublished periods", () => {
    expect(periodState(period("draft", "2026-12-01", "2026-12-31"), "2026-12-12")).toBe("draft");
    expect(periodState(period("paused", "2026-12-01", "2026-12-31"), "2026-12-12")).toBe("paused");
    expect(periodState(period("ended", "2026-12-01", "2026-12-31"), "2026-12-12")).toBe("ended");
    expect(periodState(period("cancelled", "2026-12-01", "2026-12-31"), "2026-12-12")).toBe(
      "cancelled",
    );
  });

  it("announces a published period before its start date", () => {
    expect(periodState(period("scheduled", "2026-12-15", "2026-12-30"), "2026-12-14")).toBe(
      "scheduled",
    );
    // A legacy open period with a future start still behaves as scheduled.
    expect(periodState(period("open", "2026-12-15", "2026-12-30"), "2026-12-14")).toBe("scheduled");
    expect(periodStateLabel(period("scheduled", "2026-12-15", "2026-12-30"), "2026-12-14")).toBe(
      "Sắp mở",
    );
  });

  it("accepts applications on the start date and through the inclusive end date", () => {
    const p = period("scheduled", "2026-12-15", "2026-12-30");
    expect(periodState(p, "2026-12-15")).toBe("open");
    expect(periodState(p, "2026-12-30")).toBe("open");
    expect(periodAcceptsApplications(p, "2026-12-15")).toBe(true);
    expect(periodAcceptsApplications(p, "2026-12-30")).toBe(true);
  });

  it("is finished the day after the end date", () => {
    const p = period("scheduled", "2026-12-15", "2026-12-30");
    expect(periodState(p, "2026-12-31")).toBe("ended");
    expect(periodAcceptsApplications(p, "2026-12-31")).toBe(false);
  });
});

describe("findOverlappingPeriod", () => {
  const open = period("open", "2026-12-01", "2026-12-20", "open");
  const next = period("scheduled", "2026-12-15", "2026-12-31", "next");
  const later = period("scheduled", "2027-01-05", "2027-01-20", "later");
  const draft = period("draft", "2026-12-18", "2026-12-28", "draft");

  it("rejects a candidate whose dates intersect another published period", () => {
    expect(findOverlappingPeriod([open], next, "2026-12-10")?.id).toBe("open");
    expect(
      findOverlappingPeriod(
        [open],
        period("scheduled", "2026-12-20", "2026-12-28", "new"),
        "2026-12-10",
      )?.id,
    ).toBe("open");
  });

  it("ignores drafts, ended periods and the period itself", () => {
    expect(findOverlappingPeriod([draft], next, "2026-12-10")).toBeNull();
    expect(findOverlappingPeriod([open], { ...open, status: "open" }, "2026-12-10")).toBeNull();
    expect(
      findOverlappingPeriod(
        [period("open", "2026-12-01", "2026-12-05", "old")],
        next,
        "2026-12-10",
      ),
    ).toBeNull();
  });

  it("allows back-to-back schedules", () => {
    expect(findOverlappingPeriod([open], later, "2026-12-10")).toBeNull();
    expect(
      findOverlappingPeriod(
        [open],
        period("scheduled", "2026-12-21", "2026-12-28", "new"),
        "2026-12-10",
      ),
    ).toBeNull();
  });

  it("rejects a paused or ended period as the candidate", () => {
    expect(findOverlappingPeriod([open], { ...next, status: "paused" }, "2026-12-10")).toBeNull();
    expect(findOverlappingPeriod([open], { ...next, status: "ended" }, "2026-12-10")).toBeNull();
  });

  it("rejects two future scheduled periods that share one day", () => {
    expect(
      findOverlappingPeriod(
        [period("scheduled", "2027-01-01", "2027-01-10", "a")],
        period("scheduled", "2027-01-10", "2027-01-20", "b"),
        "2026-12-10",
      )?.id,
    ).toBe("a");
  });
});

describe("Vietnam calendar dates", () => {
  it("uses the Vietnam day on both sides of UTC midnight", () => {
    // 23:59 UTC is already the next day in Vietnam (UTC+7).
    expect(vietnamTodayISO(new Date("2026-12-12T16:59:00Z"))).toBe("2026-12-12");
    expect(vietnamTodayISO(new Date("2026-12-12T17:00:00Z"))).toBe("2026-12-13");
    expect(todayISO(new Date("2026-12-12T17:00:00Z"))).toBe("2026-12-13");
  });

  it("finds the next Vietnam midnight", () => {
    expect(nextVietnamMidnight(new Date("2026-12-12T03:00:00Z")).toISOString()).toBe(
      "2026-12-12T17:00:00.000Z",
    );
    expect(nextVietnamMidnight(new Date("2026-12-12T18:00:00Z")).toISOString()).toBe(
      "2026-12-13T17:00:00.000Z",
    );
  });

  it("counts whole calendar days between dates", () => {
    expect(calendarDaysBetween("2026-12-12", "2026-12-15")).toBe(3);
    expect(calendarDaysBetween("2026-12-15", "2026-12-12")).toBe(-3);
    expect(calendarDaysBetween("2026-12-12", "2026-12-12")).toBe(0);
    expect(calendarDaysBetween("2026-02-28", "2026-03-01")).toBe(1);
  });
});

describe("public visibility", () => {
  const p = (status: string, starts_on = "2026-12-15", ends_on = "2026-12-30") =>
    ({ id: "p", name: "Đợt", description: "", starts_on, ends_on, status }) as PublicPeriod;

  it("publishes an open period immediately", () => {
    expect(isPubliclyVisiblePeriod(p("open"), "2026-12-12")).toBe(true);
    expect(isPubliclyVisiblePeriod(p("open"), "2026-12-20")).toBe(true);
  });

  it("hides a scheduled launch before its start date and shows it from the start date", () => {
    expect(isPubliclyVisiblePeriod(p("scheduled"), "2026-12-14")).toBe(false);
    expect(isPubliclyVisiblePeriod(p("scheduled"), "2026-12-15")).toBe(true);
    expect(isPubliclyVisiblePeriod(p("scheduled"), "2026-12-20")).toBe(true);
  });

  it("never publishes draft, paused, cancelled or ended periods", () => {
    for (const status of ["draft", "paused", "cancelled", "ended"]) {
      expect(isPubliclyVisiblePeriod(p(status), "2026-12-20")).toBe(false);
    }
  });
});

describe("periodAdminLabel", () => {
  it("distinguishes a hidden scheduled launch from an announced open one", () => {
    expect(periodAdminLabel(period("scheduled", "2026-12-15", "2026-12-30"), "2026-12-12")).toBe(
      "Hẹn công khai",
    );
    expect(periodAdminLabel(period("open", "2026-12-15", "2026-12-30"), "2026-12-12")).toBe(
      "Sắp mở",
    );
    expect(periodAdminLabel(period("scheduled", "2026-12-01", "2026-12-30"), "2026-12-12")).toBe(
      "Đang mở",
    );
    expect(periodAdminLabel(period("paused", "2026-12-01", "2026-12-30"), "2026-12-12")).toBe(
      "Tạm đóng",
    );
  });
});

describe("publicRecruitmentState", () => {
  const announced: PublicPeriod = {
    id: "soon",
    name: "Tuyển Gen 6",
    description: "Mô tả",
    starts_on: "2026-12-15",
    ends_on: "2026-12-30",
    status: "open",
  };
  const scheduled: PublicPeriod = { ...announced, id: "hidden", status: "scheduled" };
  const accepting: PublicPeriod = {
    id: "now",
    name: "Tuyển Gen 5",
    description: "Mô tả",
    starts_on: "2026-12-01",
    ends_on: "2026-12-20",
    status: "open",
  };

  it("returns none when nothing is visible", () => {
    expect(publicRecruitmentState([], "2026-12-12")).toEqual({ kind: "none" });
    expect(publicRecruitmentState([{ ...announced, status: "draft" }], "2026-12-12")).toEqual({
      kind: "none",
    });
    expect(publicRecruitmentState([{ ...announced, status: "paused" }], "2026-12-12")).toEqual({
      kind: "none",
    });
  });

  it("hides a scheduled launch before its start date and opens it on the start date", () => {
    expect(publicRecruitmentState([scheduled], "2026-12-14")).toEqual({ kind: "none" });
    expect(publicRecruitmentState([scheduled], "2026-12-15").kind).toBe("open");
  });

  it("announces the nearest published future period with whole days left", () => {
    const state = publicRecruitmentState([announced], "2026-12-12");
    expect(state.kind).toBe("upcoming");
    if (state.kind !== "upcoming") return;
    expect(state.period.id).toBe("soon");
    expect(state.days).toBe(3);
    expect(daysUntilPeriodStart(state.period, "2026-12-12")).toBe(3);
  });

  it("picks the nearest of several announced periods", () => {
    const later = { ...announced, id: "later", starts_on: "2027-01-05" };
    const state = publicRecruitmentState([later, announced], "2026-12-12");
    expect(state.kind === "upcoming" && state.period.id).toBe("soon");
  });

  it("prefers a period that already accepts applications", () => {
    const state = publicRecruitmentState([announced, accepting], "2026-12-12");
    expect(state).toEqual({ kind: "open", period: accepting });
  });

  it("switches to open on the start date and hides after the inclusive end date", () => {
    expect(publicRecruitmentState([announced], "2026-12-15").kind).toBe("open");
    expect(publicRecruitmentState([announced], "2026-12-30").kind).toBe("open");
    expect(publicRecruitmentState([announced], "2026-12-31")).toEqual({ kind: "none" });
  });

  it("never announces an ended or cancelled period", () => {
    expect(publicRecruitmentState([{ ...accepting, status: "ended" }], "2026-12-12")).toEqual({
      kind: "none",
    });
    expect(publicRecruitmentState([{ ...announced, status: "cancelled" }], "2026-12-12")).toEqual({
      kind: "none",
    });
  });
});

describe("admissionWish", () => {
  const wishes = [
    { rank: 1, status: "approved", department: "academic", position: "Thành viên" },
    { rank: 2, status: "rejected", department: "comms", position: "Phó Ban" },
  ];

  it("rejects when the requested rank does not exist", () => {
    expect(admissionWish(wishes, 3)).toEqual({
      ok: false,
      error: "Không tìm thấy nguyện vọng.",
    });
  });

  it("rejects when the wish is not approved", () => {
    expect(admissionWish(wishes, 2)).toEqual({
      ok: false,
      error: "Nguyện vọng này chưa được chấp thuận.",
    });
  });

  it("rejects when another wish is still pending", () => {
    expect(
      admissionWish(
        [
          { rank: 1, status: "approved", department: "academic", position: "Thành viên" },
          { rank: 2, status: "reviewing", department: "comms", position: "Thành viên" },
        ],
        1,
      ),
    ).toEqual({
      ok: false,
      error: "Còn nguyện vọng đang xét, chưa thể kết nạp.",
    });
  });

  it("returns department and validated defaultPosition when valid", () => {
    expect(admissionWish(wishes, 1)).toEqual({
      ok: true,
      department: "academic",
      position: "Thành viên",
    });
    expect(
      admissionWish(
        [{ rank: 1, status: "approved", department: "executive", position: "Thành viên" }],
        1,
      ),
    ).toEqual({
      ok: true,
      department: "executive",
      position: "Thư ký",
    });
  });
});
