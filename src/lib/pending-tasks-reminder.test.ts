import { describe, expect, it } from "vitest";
import {
  clearPendingTasksSeen,
  hasUnseenPendingTasks,
  markPendingTasksSeen,
  pendingTaskKey,
  readSeenPendingKeys,
  summarizePendingTasks,
} from "./pending-tasks-reminder";

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => void map.delete(key),
    setItem: (key, value) => void map.set(key, value),
  };
}

describe("pending-tasks-reminder storage helpers", () => {
  it("opens once per session and re-opens when a new task arrives", () => {
    const store = memoryStorage();
    const first = [{ id: "t1", status: "assigned" }];

    expect(hasUnseenPendingTasks(first, readSeenPendingKeys("m1", store))).toBe(true);

    markPendingTasksSeen("m1", first, store);
    expect(hasUnseenPendingTasks(first, readSeenPendingKeys("m1", store))).toBe(false);

    // A newly assigned task re-triggers the reminder in the same session.
    const withNew = [...first, { id: "t2", status: "assigned" }];
    expect(hasUnseenPendingTasks(withNew, readSeenPendingKeys("m1", store))).toBe(true);
  });

  it("re-triggers when a previously seen assigned task is later sent back for revision", () => {
    const store = memoryStorage();
    markPendingTasksSeen("m1", [{ id: "t1", status: "assigned" }], store);

    expect(pendingTaskKey({ id: "t1", status: "revision" })).toBe("t1:revision");
    expect(
      hasUnseenPendingTasks([{ id: "t1", status: "revision" }], readSeenPendingKeys("m1", store)),
    ).toBe(true);
  });

  it("keeps members isolated and clears state on sign-out", () => {
    const store = memoryStorage();
    const list = [{ id: "t1", status: "assigned" }];
    markPendingTasksSeen("m1", list, store);

    expect(hasUnseenPendingTasks(list, readSeenPendingKeys("m2", store))).toBe(true);

    clearPendingTasksSeen("m1", store);
    expect(hasUnseenPendingTasks(list, readSeenPendingKeys("m1", store))).toBe(true);
  });
});

describe("summarizePendingTasks", () => {
  it("handles assigned-only, revision-only, and mixed lists", () => {
    expect(summarizePendingTasks([{ status: "assigned" }, { status: "assigned" }])).toMatchObject({
      assigned: 2,
      revision: 0,
      heading: "Bạn có 2 nhiệm vụ mới chưa nhận",
    });

    expect(summarizePendingTasks([{ status: "revision" }])).toMatchObject({
      assigned: 0,
      revision: 1,
      heading: "Bạn có 1 nhiệm vụ cần làm lại",
    });

    expect(summarizePendingTasks([{ status: "assigned" }, { status: "revision" }])).toMatchObject({
      assigned: 1,
      revision: 1,
      heading: "Bạn có 2 nhiệm vụ cần tiếp nhận",
    });
  });
});
