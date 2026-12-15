import { describe, expect, it } from "vitest";
import {
  NO_TASK_RIGHTS,
  approveConfirmCopy,
  buildEvidence,
  canDragTask,
  columnOf,
  doneStreakCopy,
  dropAction,
  dueBadge,
  dueBadgeTone,
  dueLabel,
  groupTasks,
  liveStreakCopy,
  myActionLabel,
  myTaskAction,
  previewApprovals,
  taskRights,
  type Task,
  type TaskMember,
  type TaskViewer,
} from "./shared";

const member = (id: string, full_name: string, department: string): TaskMember => ({
  id,
  full_name,
  member_code: `TML-MBR-${id}`,
  department,
});

const task = (over: Partial<Task> & Pick<Task, "id" | "assignee_id" | "created_at">): Task => ({
  title: "Trực bàn thông tin sự kiện",
  description: "",
  department: "comms",
  priority: "medium",
  due_on: null,
  points: 10,
  status: "assigned",
  evidence_url: "",
  report_note: "",
  review_note: "",
  assigned_by_name: "Quản trị viên",
  assigned_by_note: "",
  created_by: null,
  ...over,
});

describe("groupTasks", () => {
  it("keeps one card per assignee, even for the same title created at the same moment", () => {
    const members = [member("a", "Nguyễn An", "comms"), member("b", "Trần Bình", "academic")];
    const cards = groupTasks(
      [
        task({
          id: "t1",
          assignee_id: "a",
          department: "comms",
          created_at: "2026-01-01T10:00:00Z",
        }),
        task({
          id: "t2",
          assignee_id: "b",
          department: "academic",
          created_at: "2026-01-01T10:00:01Z",
        }),
      ],
      members,
    );

    expect(cards).toHaveLength(2);
    expect(cards.every((card) => card.assignees.length === 1)).toBe(true);
    expect(cards.every((card) => card.rawTasks.length === 1)).toBe(true);
    expect(cards.map((card) => card.assignees[0]!.id)).toEqual(["b", "a"]);
  });

  it("keeps each member's own status independent", () => {
    const members = [member("a", "Nguyễn An", "comms"), member("b", "Trần Bình", "comms")];
    const cards = groupTasks(
      [
        task({ id: "t1", assignee_id: "a", created_at: "2026-01-01T10:00:00Z" }),
        task({
          id: "t2",
          assignee_id: "b",
          status: "submitted",
          created_at: "2026-01-01T10:00:01Z",
        }),
      ],
      members,
    );

    expect(cards.map((card) => card.status).sort()).toEqual(["assigned", "submitted"]);
  });

  it("maps member details onto the card and falls back when the member is gone", () => {
    const cards = groupTasks(
      [
        task({ id: "t1", assignee_id: "a", created_at: "2026-01-01T10:00:00Z" }),
        task({
          id: "t2",
          assignee_id: "ghost",
          department: "design",
          created_at: "2026-01-01T10:00:01Z",
        }),
      ],
      [member("a", "Nguyễn An", "comms")],
    );

    const known = cards.find((card) => card.id === "t1")!;
    expect(known.assignees[0]).toMatchObject({
      full_name: "Nguyễn An",
      member_code: "TML-MBR-a",
      department: "comms",
    });

    const missing = cards.find((card) => card.id === "t2")!;
    expect(missing.assignees[0]).toMatchObject({
      full_name: "Thành viên",
      member_code: "—",
      department: "design",
    });
  });

  it("sorts cards newest first", () => {
    const cards = groupTasks(
      [
        task({ id: "old", assignee_id: "a", created_at: "2026-01-01T09:00:00Z" }),
        task({ id: "new", assignee_id: "a", created_at: "2026-01-01T10:00:00Z" }),
      ],
      [member("a", "Nguyễn An", "comms")],
    );

    expect(cards.map((card) => card.id)).toEqual(["new", "old"]);
  });
});

describe("taskRights", () => {
  const viewerHead: TaskViewer = {
    userId: "user-head",
    memberId: "mbr-head",
    department: "comms",
    perms: {
      isAdmin: false,
      actions: {
        "tasks.edit": "own",
      },
    },
  };

  const adminViewer: TaskViewer = {
    userId: "user-admin",
    memberId: "mbr-admin",
    department: "executive",
    perms: {
      isAdmin: true,
      actions: {},
    },
  };

  it("denies edit/remove/review to department head if assigned by someone else", () => {
    const t = task({
      id: "t1",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: "user-cofounder",
      status: "submitted",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(t, viewerHead)).toEqual({ edit: false, remove: false, review: false });
  });

  it("allows edit/remove but not review when assigned by self and not yet submitted", () => {
    const t = task({
      id: "t2",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: "user-head",
      status: "assigned",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(t, viewerHead)).toEqual({ edit: true, remove: true, review: false });
  });

  it("allows review on submitted task assigned by self to others, but forbids self-review", () => {
    const tOther = task({
      id: "t3-other",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: "user-head",
      status: "submitted",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(tOther, viewerHead).review).toBe(true);

    const tSelf = task({
      id: "t3-self",
      assignee_id: "mbr-head",
      department: "comms",
      created_by: "user-head",
      status: "submitted",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(tSelf, viewerHead).review).toBe(false);
  });

  it("allows all rights to admin even for tasks assigned by others or with null created_by", () => {
    const t = task({
      id: "t4",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: null,
      status: "submitted",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(t, adminViewer)).toEqual({ edit: true, remove: true, review: true });
  });

  it("disallows edit and remove when status is done, even for admin", () => {
    const t = task({
      id: "t5",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: "user-admin",
      status: "done",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(t, adminViewer)).toEqual({ edit: false, remove: false, review: false });
  });

  it("disallows edit when user assigned but lacks permission for the task's department", () => {
    const t = task({
      id: "t6",
      assignee_id: "mbr-staff",
      department: "academic",
      created_by: "user-head",
      status: "assigned",
      created_at: "2026-01-01T10:00:00Z",
    });
    const rights = taskRights(t, viewerHead);
    expect(rights.edit).toBe(false);
    expect(rights.remove).toBe(false);
  });

  it("returns NO_TASK_RIGHTS when viewer is null", () => {
    const t = task({
      id: "t7",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: "user-head",
      status: "assigned",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(t, null)).toEqual(NO_TASK_RIGHTS);
  });

  it("returns NO_TASK_RIGHTS when creator holds only tasks.view without tasks.edit", () => {
    const viewOnlyViewer: TaskViewer = {
      userId: "user-head",
      memberId: "mbr-head",
      department: "comms",
      perms: {
        isAdmin: false,
        actions: { "tasks.view": "own" },
      },
    };
    const t = task({
      id: "t8",
      assignee_id: "mbr-staff",
      department: "comms",
      created_by: "user-head",
      status: "submitted",
      created_at: "2026-01-01T10:00:00Z",
    });
    expect(taskRights(t, viewOnlyViewer)).toEqual(NO_TASK_RIGHTS);
  });
});

describe("myTaskAction", () => {
  const viewer: TaskViewer = {
    userId: "u1",
    memberId: "m1",
    department: "comms",
    perms: { isAdmin: false, actions: {} },
  };

  it("returns null when task belongs to another member or viewer is missing memberId", () => {
    const tOther = task({ id: "t1", assignee_id: "m2", created_at: "2026-01-01T00:00:00Z" });
    expect(myTaskAction(tOther, viewer)).toBeNull();
    expect(myTaskAction(tOther, null)).toBeNull();
    expect(myTaskAction(tOther, { ...viewer, memberId: null })).toBeNull();
  });

  it("returns start for assigned or revision", () => {
    const tAssigned = task({
      id: "t1",
      assignee_id: "m1",
      status: "assigned",
      created_at: "2026-01-01T00:00:00Z",
    });
    const tRevision = task({
      id: "t2",
      assignee_id: "m1",
      status: "revision",
      created_at: "2026-01-01T00:00:00Z",
    });
    expect(myTaskAction(tAssigned, viewer)).toBe("start");
    expect(myTaskAction(tRevision, viewer)).toBe("start");
  });

  it("returns submit for in_progress", () => {
    const tProgress = task({
      id: "t1",
      assignee_id: "m1",
      status: "in_progress",
      created_at: "2026-01-01T00:00:00Z",
    });
    expect(myTaskAction(tProgress, viewer)).toBe("submit");
  });

  it("returns null for submitted or done", () => {
    const tSubmitted = task({
      id: "t1",
      assignee_id: "m1",
      status: "submitted",
      created_at: "2026-01-01T00:00:00Z",
    });
    const tDone = task({
      id: "t2",
      assignee_id: "m1",
      status: "done",
      created_at: "2026-01-01T00:00:00Z",
    });
    expect(myTaskAction(tSubmitted, viewer)).toBeNull();
    expect(myTaskAction(tDone, viewer)).toBeNull();
  });
});

describe("myActionLabel", () => {
  it("labels action correctly depending on status and action", () => {
    const tAssigned = task({
      id: "t1",
      assignee_id: "m1",
      status: "assigned",
      created_at: "2026-01-01T00:00:00Z",
    });
    const tRevision = task({
      id: "t2",
      assignee_id: "m1",
      status: "revision",
      created_at: "2026-01-01T00:00:00Z",
    });
    const tProgress = task({
      id: "t3",
      assignee_id: "m1",
      status: "in_progress",
      created_at: "2026-01-01T00:00:00Z",
    });

    expect(myActionLabel(tAssigned, "start")).toBe("Tiếp nhận");
    expect(myActionLabel(tRevision, "start")).toBe("Nhận làm lại");
    expect(myActionLabel(tProgress, "submit")).toBe("Nộp báo cáo");
  });
});

describe("buildEvidence", () => {
  it("accepts valid link mode", () => {
    const res = buildEvidence({
      mode: "link",
      link: "https://drive.google.com/file/d/123",
      to: "",
      when: "",
      note: "Đã hoàn thành báo cáo",
    });
    expect(res).toEqual({
      ok: true,
      evidence: "https://drive.google.com/file/d/123",
      note: "Đã hoàn thành báo cáo",
    });
  });

  it("rejects link missing http/https", () => {
    const res = buildEvidence({
      mode: "link",
      link: "drive.google.com/file/d/123",
      to: "",
      when: "",
      note: "note",
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("http");
  });

  it("rejects zalo mode with missing recipient or note", () => {
    const noTo = buildEvidence({
      mode: "zalo",
      link: "",
      to: " ",
      when: "",
      note: "Nội dung",
    });
    expect(noTo.ok).toBe(false);

    const noNote = buildEvidence({
      mode: "zalo",
      link: "",
      to: "Nhóm Ban Thiết Kế",
      when: "",
      note: " ",
    });
    expect(noNote.ok).toBe(false);
  });

  it("formats zalo evidence replacing | with / and appending when", () => {
    const res = buildEvidence({
      mode: "zalo",
      link: "",
      to: "A|B",
      when: "20h 7/11",
      note: "Đã gửi file ảnh qua Zalo",
    });
    expect(res).toEqual({
      ok: true,
      evidence: "zalo:A/B | 20h 7/11",
      note: "Đã gửi file ảnh qua Zalo",
    });
  });

  it("rejects note longer than 2000 characters", () => {
    const longNote = "a".repeat(2001);
    const res = buildEvidence({
      mode: "link",
      link: "https://example.com",
      to: "",
      when: "",
      note: longNote,
    });
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toContain("2.000");
  });
});

describe("dueBadge", () => {
  const base = { id: "t-badge", assignee_id: "m-staff", created_at: "2026-11-01T09:00:00" };

  it("marks a done task finished after the deadline in red", () => {
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: "2026-11-09",
        completed_at: "2026-11-14T12:00:00",
      }),
    );
    expect(badge.label).toBe("Xong 14/11/2026");
    expect(badge.tone).toContain("destructive");
  });

  it("marks a done task finished before the deadline in green", () => {
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: "2026-11-20",
        completed_at: "2026-11-14T12:00:00",
      }),
    );
    expect(badge.tone).toContain("success");
  });

  it("treats finishing on the deadline day as on time", () => {
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: "2026-11-14",
        completed_at: "2026-11-14T12:00:00",
      }),
    );
    expect(badge.tone).toContain("success");
  });

  it("keeps the plain label for a done task without a deadline", () => {
    const badge = dueBadge(
      task({ ...base, status: "done", due_on: null, completed_at: "2026-11-14T12:00:00" }),
    );
    expect(badge).toEqual({ label: "Hoàn thành", tone: "text-muted-foreground" });
  });

  it("shows the submission date of a submitted task", () => {
    const badge = dueBadge(
      task({
        ...base,
        status: "submitted",
        due_on: "2026-11-09",
        submitted_at: "2026-11-14T12:00:00",
      }),
    );
    expect(badge.label).toBe("Nộp 14/11/2026");
    expect(badge.tone).toContain("destructive");
  });

  it("falls back to the deadline label for open tasks", () => {
    const open = task({ ...base, status: "todo", due_on: "2026-11-09" });
    expect(dueBadge(open)).toEqual({
      label: dueLabel("2026-11-09", "todo"),
      tone: dueBadgeTone("2026-11-09"),
    });
  });

  it("judges a done task by the day it was submitted, not the day it was reviewed", () => {
    // On time on 09/11, reviewed four days later: still green.
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: "2026-11-09",
        submitted_at: "2026-11-09T10:00:00+07:00",
        completed_at: "2026-11-13T10:00:00+07:00",
      }),
    );
    expect(badge.label).toBe("Xong 13/11/2026");
    expect(badge.tone).toContain("success");
  });

  it("falls back to completed_at when a legacy row has no submitted_at", () => {
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: "2026-11-09",
        completed_at: "2026-11-14T12:00:00",
      }),
    );
    expect(badge.tone).toContain("destructive");
  });

  it("always counts a deadline extended after it had passed as late", () => {
    // Due date pushed to 20/11 after the 09/11 deadline: the streak was already decided.
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: "2026-11-20",
        overdue_extended: true,
        submitted_at: "2026-11-10T10:00:00+07:00",
        completed_at: "2026-11-21T10:00:00+07:00",
      }),
    );
    expect(badge.tone).toContain("destructive");
  });

  it("still marks a task late when an overdue deadline was cleared to null", () => {
    const badge = dueBadge(
      task({
        ...base,
        status: "done",
        due_on: null,
        overdue_extended: true,
        submitted_at: "2026-11-10T10:00:00+07:00",
        completed_at: "2026-11-12T10:00:00+07:00",
      }),
    );
    expect(badge.label).toBe("Xong 12/11/2026");
    expect(badge.tone).toContain("destructive");
  });

  it("compares on the Vietnam calendar, so a late-night submission keeps its day", () => {
    // 23:30 on 09/11 in Vietnam (16:30Z) is still on time for a 09/11 deadline.
    const badge = dueBadge(
      task({
        ...base,
        status: "submitted",
        due_on: "2026-11-09",
        submitted_at: "2026-11-09T16:30:00Z",
      }),
    );
    expect(badge.label).toBe("Nộp 09/11/2026");
    expect(badge.tone).toContain("success");
  });
});

describe("previewApprovals", () => {
  const staff = {
    id: "m-staff",
    task_streak: 4,
  };

  it("pays the base points plus the tier bonus of the new streak", () => {
    const preview = previewApprovals(
      [
        task({
          id: "a",
          assignee_id: staff.id,
          created_at: "2026-11-01T09:00:00",
          status: "submitted",
          due_on: "2026-11-09",
          submitted_at: "2026-11-08T10:00:00+07:00",
          points: 10,
        }),
      ],
      staff,
    );
    expect(preview.basePoints).toBe(10);
    // Streak 4 → 5 = +20% of 10đ.
    expect(preview.bonusPoints).toBe(2);
    expect(preview.totalPoints).toBe(12);
    expect(preview.lines[0]!.evaluation.outcome).toBe("increment");
  });

  it("evaluates several approvals of one member in order, raising the streak each time", () => {
    const preview = previewApprovals(
      [
        task({
          id: "a",
          assignee_id: staff.id,
          created_at: "2026-11-01T09:00:00",
          status: "submitted",
          due_on: "2026-11-09",
          submitted_at: "2026-11-08T10:00:00+07:00",
          points: 10,
        }),
        task({
          id: "b",
          assignee_id: staff.id,
          created_at: "2026-11-02T09:00:00",
          status: "submitted",
          due_on: "2026-11-09",
          submitted_at: "2026-11-08T10:00:00+07:00",
          points: 10,
        }),
      ],
      staff,
    );
    // 4 → 5 (+20% = 2đ) then 5 → 6 (+20% = 2đ).
    expect(preview.lines.map((line) => line.evaluation.nextStreak)).toEqual([5, 6]);
    expect(preview.totalPoints).toBe(24);
  });

  it("pays nothing to a leader", () => {
    const leader = { ...staff, is_leader: true, task_streak: 0 };
    const preview = previewApprovals(
      [
        task({
          id: "a",
          assignee_id: leader.id,
          created_at: "2026-11-01T09:00:00",
          status: "submitted",
          due_on: "2026-11-09",
          submitted_at: "2026-11-08T10:00:00+07:00",
        }),
      ],
      leader,
    );
    expect(preview.isLeader).toBe(true);
    expect(preview.lines[0]!.evaluation.outcome).toBe("leader");
    expect(preview.totalPoints).toBe(0);
  });

  it("keeps the streak and the base points when the work was late", () => {
    const preview = previewApprovals(
      [
        task({
          id: "a",
          assignee_id: staff.id,
          created_at: "2026-11-01T09:00:00",
          status: "submitted",
          due_on: "2026-11-09",
          submitted_at: "2026-11-12T10:00:00+07:00",
        }),
      ],
      staff,
    );
    expect(preview.lines[0]!.evaluation.outcome).toBe("reset");
    expect(preview.basePoints).toBe(10);
    expect(preview.bonusPoints).toBe(0);
  });
});

describe("columnOf", () => {
  it("resolves column keys correctly and returns null for unknown statuses", () => {
    expect(columnOf("assigned")).toBe("todo");
    expect(columnOf("revision")).toBe("todo");
    expect(columnOf("in_progress")).toBe("in_progress");
    expect(columnOf("submitted")).toBe("review");
    expect(columnOf("done")).toBe("done");
    expect(columnOf("unknown_status")).toBeNull();
  });
});

describe("dropAction and canDragTask", () => {
  const staffMember = member("m-staff", "Nguyễn Văn Staff", "comms");
  const headMember = member("m-head", "Trần Trưởng Ban", "comms");

  const staffViewer: TaskViewer = {
    userId: "u-staff",
    memberId: "m-staff",
    department: "comms",
    perms: { isAdmin: false, actions: {} },
  };

  const headViewer: TaskViewer = {
    userId: "u-head",
    memberId: "m-head",
    department: "comms",
    perms: {
      isAdmin: false,
      actions: {
        "tasks.edit": "own",
      },
    },
  };

  const adminViewer: TaskViewer = {
    userId: "u-admin",
    memberId: "m-admin",
    department: "executive",
    perms: { isAdmin: true, actions: {} },
  };

  it("handles assignee dragging assigned task: only to in_progress", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t1",
          assignee_id: "m-staff",
          status: "assigned",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember],
    );
    expect(dropAction(card!, "in_progress", staffViewer)).toBe("start");
    expect(dropAction(card!, "todo", staffViewer)).toBeNull();
    expect(dropAction(card!, "review", staffViewer)).toBeNull();
    expect(dropAction(card!, "done", staffViewer)).toBeNull();
    expect(canDragTask(card!, staffViewer)).toBe(true);
  });

  it("handles assignee dragging revision task: only to in_progress", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t2",
          assignee_id: "m-staff",
          status: "revision",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember],
    );
    expect(dropAction(card!, "in_progress", staffViewer)).toBe("start");
    expect(canDragTask(card!, staffViewer)).toBe(true);
  });

  it("handles assignee dragging in_progress task: only to review", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t3",
          assignee_id: "m-staff",
          status: "in_progress",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember],
    );
    expect(dropAction(card!, "review", staffViewer)).toBe("submit");
    expect(dropAction(card!, "todo", staffViewer)).toBeNull();
    expect(dropAction(card!, "done", staffViewer)).toBeNull();
    expect(canDragTask(card!, staffViewer)).toBe(true);
  });

  it("handles assigner with review right dragging submitted task of another member", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t4",
          assignee_id: "m-staff",
          created_by: "u-head",
          department: "comms",
          status: "submitted",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember, headMember],
    );
    expect(dropAction(card!, "done", headViewer)).toBe("approve");
    expect(dropAction(card!, "todo", headViewer)).toBe("revise");
    expect(dropAction(card!, "in_progress", headViewer)).toBeNull();
    expect(dropAction(card!, "review", headViewer)).toBeNull();
    expect(canDragTask(card!, headViewer)).toBe(true);
  });

  it("disallows non-assigner head from dragging submitted task", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t5",
          assignee_id: "m-staff",
          created_by: "u-cofounder",
          department: "comms",
          status: "submitted",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember],
    );
    expect(dropAction(card!, "done", headViewer)).toBeNull();
    expect(dropAction(card!, "todo", headViewer)).toBeNull();
    expect(dropAction(card!, "in_progress", headViewer)).toBeNull();
    expect(canDragTask(card!, headViewer)).toBe(false);
  });

  it("disallows dragging completed task even for admin", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t6",
          assignee_id: "m-staff",
          status: "done",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember],
    );
    expect(dropAction(card!, "todo", adminViewer)).toBeNull();
    expect(dropAction(card!, "in_progress", adminViewer)).toBeNull();
    expect(dropAction(card!, "review", adminViewer)).toBeNull();
    expect(canDragTask(card!, adminViewer)).toBe(false);
  });

  it("returns false for canDragTask when viewer is null", () => {
    const [card] = groupTasks(
      [
        task({
          id: "t7",
          assignee_id: "m-staff",
          status: "assigned",
          created_at: "2026-01-01T00:00:00Z",
        }),
      ],
      [staffMember],
    );
    expect(canDragTask(card!, null)).toBe(false);
    expect(dropAction(card!, "in_progress", null)).toBeNull();
  });
});

describe("approveConfirmCopy", () => {
  it("formats leader copy without points or streak", () => {
    const single = approveConfirmCopy({
      isLeader: true,
      count: 1,
      title: "Họp ban",
      basePoints: 0,
      hasStreakEligible: false,
    });
    expect(single.description).toContain("Thẻ Lãnh đạo không tích lũy điểm và chuỗi");
    expect(single.confirmLabel).toBe("Duyệt hoàn thành");
    expect(single.successToast).toContain("không tích lũy điểm");

    const multi = approveConfirmCopy({
      isLeader: true,
      count: 2,
      title: "Họp ban",
      basePoints: 0,
      hasStreakEligible: false,
    });
    expect(multi.description).toContain("2 báo cáo");
  });

  it("formats member copy with optional streak note", () => {
    const withStreak = approveConfirmCopy({
      isLeader: false,
      count: 1,
      title: "Thiết kế poster",
      basePoints: 10,
      hasStreakEligible: true,
    });
    expect(withStreak.description).toContain("10 điểm gốc");
    expect(withStreak.description).toContain("thưởng chuỗi theo Quy chế");
    expect(withStreak.confirmLabel).toBe("Duyệt và cộng điểm");
    expect(withStreak.successToast).toBe("Đã duyệt và cộng 10 điểm gốc");

    const multiNoStreak = approveConfirmCopy({
      isLeader: false,
      count: 3,
      title: "Việc chung",
      basePoints: 15,
      hasStreakEligible: false,
    });
    expect(multiNoStreak.description).toContain("3 báo cáo");
    expect(multiNoStreak.description).not.toContain("thưởng chuỗi");
  });
});

describe("doneStreakCopy", () => {
  it("handles legacy, bonus, late, no-deadline, revised, zero-point and pre-tier tasks", () => {
    expect(
      doneStreakCopy({
        streak_at_completion: null,
        points: 10,
        due_on: "2026-11-10",
      }),
    ).toContain("trước khi áp dụng");

    expect(
      doneStreakCopy({
        streak_at_completion: 5,
        streak_bonus_pct: 20,
        streak_bonus_points: 2,
        points: 10,
        due_on: "2026-11-10",
      }),
    ).toBe("Chuỗi x5 (+20%) · +2đ thưởng chuỗi — tổng +12đ.");

    expect(
      doneStreakCopy({
        streak_at_completion: 0,
        streak_bonus_points: 0,
        points: 10,
        due_on: "2026-11-10",
      }),
    ).toContain("nộp trễ hạn");

    expect(
      doneStreakCopy({
        streak_at_completion: 2,
        streak_bonus_points: 0,
        points: 10,
        due_on: null,
      }),
    ).toContain("không đặt hạn chót");

    expect(
      doneStreakCopy({
        streak_at_completion: 2,
        streak_bonus_points: 0,
        points: 10,
        due_on: "2026-11-10",
        revision_count: 1,
      }),
    ).toContain("từng làm lại");

    expect(
      doneStreakCopy({
        streak_at_completion: 2,
        streak_bonus_points: 0,
        points: 0,
        due_on: "2026-11-10",
      }),
    ).toContain("0 điểm");

    expect(
      doneStreakCopy({
        streak_at_completion: 2,
        streak_bonus_points: 0,
        points: 10,
        due_on: "2026-11-10",
      }),
    ).toBe("Giữ chuỗi x2 — chưa tới mốc +10% (cần chuỗi x3).");
  });
});

describe("liveStreakCopy", () => {
  it("explains when streak is below the +10% threshold (bonusPct === 0)", () => {
    expect(
      liveStreakCopy({
        outcome: "increment",
        verb: "Duyệt",
        nextStreak: 2,
        bonusPct: 0,
        bonusPoints: 0,
        basePoints: 10,
      }),
    ).toBe("Duyệt: chuỗi x2 · +10đ gốc (cần chuỗi x3 để bắt đầu thưởng).");
  });

  it("formats bonus tier, reset, keep_revised, no_deadline, zero_points and leader", () => {
    expect(
      liveStreakCopy({
        outcome: "increment",
        verb: "Nộp hôm nay",
        nextStreak: 5,
        bonusPct: 20,
        bonusPoints: 2,
        basePoints: 10,
      }),
    ).toBe("Nộp hôm nay: chuỗi x5 (+20%) · +10đ gốc + 2đ thưởng chuỗi.");

    expect(
      liveStreakCopy({
        outcome: "reset",
        verb: "Duyệt",
        nextStreak: 0,
        bonusPct: 0,
        bonusPoints: 0,
        basePoints: 10,
      }),
    ).toContain("quá hạn → chuỗi đặt lại về 0");

    expect(
      liveStreakCopy({
        outcome: "keep_revised",
        verb: "Duyệt",
        nextStreak: 4,
        bonusPct: 0,
        bonusPoints: 0,
        basePoints: 10,
      }),
    ).toContain("giữ chuỗi x4");

    expect(
      liveStreakCopy({
        outcome: "no_deadline",
        verb: "Duyệt",
        nextStreak: 4,
        bonusPct: 0,
        bonusPoints: 0,
        basePoints: 10,
      }),
    ).toContain("không đặt hạn chót");

    expect(
      liveStreakCopy({
        outcome: "zero_points",
        verb: "Duyệt",
        nextStreak: 4,
        bonusPct: 0,
        bonusPoints: 0,
        basePoints: 0,
      }),
    ).toContain("0 điểm");

    expect(
      liveStreakCopy({
        outcome: "leader",
        verb: "Duyệt",
        nextStreak: 0,
        bonusPct: 0,
        bonusPoints: 0,
        basePoints: 0,
      }),
    ).toBe("");
  });
});
