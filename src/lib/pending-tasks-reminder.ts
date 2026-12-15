/**
 * Reminder state for tasks waiting to be accepted (`assigned`) or reworked (`revision`)
 * by the signed-in member. Keys include the status (`id:status`), so a task accepted once
 * and later sent back for revision counts as a fresh alert within the same session.
 */

export type PendingMyTask = {
  id: string;
  title: string;
  status: string;
  priority: string;
  due_on: string | null;
  points: number;
  department: string;
  assigned_by_name: string;
  review_note: string;
  created_at: string;
};

const STORAGE_PREFIX = "tml_pending_tasks_seen_";

/** Storage key scoped to one member profile so switching accounts never shares seen state. */
export const pendingSeenStorageKey = (memberId: string) => `${STORAGE_PREFIX}${memberId}`;

/** Unique reminder key: same task moving from `assigned` to `revision` triggers a new reminder. */
export const pendingTaskKey = (task: Pick<PendingMyTask, "id" | "status">) =>
  `${task.id}:${task.status}`;

export function readSeenPendingKeys(
  memberId: string,
  storage: Storage | null = typeof window !== "undefined" ? window.sessionStorage : null,
): Set<string> {
  if (!storage || !memberId) return new Set();
  try {
    const raw = storage.getItem(pendingSeenStorageKey(memberId));
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? new Set(parsed.filter((v): v is string => typeof v === "string"))
      : new Set();
  } catch {
    return new Set();
  }
}

export function markPendingTasksSeen(
  memberId: string,
  tasks: Pick<PendingMyTask, "id" | "status">[],
  storage: Storage | null = typeof window !== "undefined" ? window.sessionStorage : null,
): void {
  if (!storage || !memberId || tasks.length === 0) return;
  const seen = readSeenPendingKeys(memberId, storage);
  for (const task of tasks) seen.add(pendingTaskKey(task));
  try {
    storage.setItem(pendingSeenStorageKey(memberId), JSON.stringify([...seen]));
  } catch {
    /* private mode / quota full: fall back to in-memory dismissal */
  }
}

export function clearPendingTasksSeen(
  memberId: string | null | undefined,
  storage: Storage | null = typeof window !== "undefined" ? window.sessionStorage : null,
): void {
  if (!storage || !memberId) return;
  try {
    storage.removeItem(pendingSeenStorageKey(memberId));
  } catch {
    /* ignore */
  }
}

/** True when at least one pending task has not yet been acknowledged in this session. */
export function hasUnseenPendingTasks(
  tasks: Pick<PendingMyTask, "id" | "status">[],
  seenKeys: Set<string>,
): boolean {
  return tasks.some((task) => !seenKeys.has(pendingTaskKey(task)));
}

/** Human-friendly heading & breakdown for the reminder dialog. */
export function summarizePendingTasks(tasks: Pick<PendingMyTask, "status">[]): {
  assigned: number;
  revision: number;
  heading: string;
  subtitle: string;
} {
  let assigned = 0;
  let revision = 0;
  for (const task of tasks) {
    if (task.status === "revision") revision += 1;
    else assigned += 1;
  }
  const total = assigned + revision;

  if (assigned > 0 && revision > 0) {
    return {
      assigned,
      revision,
      heading: `Bạn có ${total} nhiệm vụ cần tiếp nhận`,
      subtitle: `${assigned} nhiệm vụ mới giao và ${revision} nhiệm vụ cần làm lại đang chờ bạn xử lý.`,
    };
  }
  if (revision > 0) {
    return {
      assigned,
      revision,
      heading: `Bạn có ${revision} nhiệm vụ cần làm lại`,
      subtitle: "Người giao việc đã gửi góp ý — bấm vào thông báo để chuyển sang trang Nhiệm vụ.",
    };
  }
  return {
    assigned,
    revision,
    heading: `Bạn có ${assigned} nhiệm vụ mới chưa nhận`,
    subtitle: "Bấm vào thông báo hoặc chọn nhiệm vụ bên dưới để chuyển ngay tới trang Nhiệm vụ.",
  };
}
