import { PRIORITY } from "@/lib/points";
import { deptName } from "@/lib/recruitment";
import {
  evaluateTaskStreak,
  vnCalendarDay,
  type TaskStreakEvaluation,
  type TaskStreakOutcome,
} from "@/lib/task-streak";
import { can, type MyPermissions } from "@/lib/permission-catalog";

export type Task = {
  id: string;
  title: string;
  description: string;
  department: string;
  assignee_id: string;
  priority: string;
  due_on: string | null;
  points: number;
  status: string;
  evidence_url: string;
  report_note: string;
  review_note: string;
  assigned_by_name: string;
  assigned_by_note: string;
  created_by: string | null;
  created_at: string;
  submitted_at?: string | null;
  completed_at?: string | null;
  /** How many times the assigner sent this task back (TASK-GE-250). */
  revision_count?: number;
  /** Deadline extended after it had already passed: the streak never survives it. */
  overdue_extended?: boolean;
  /** Streak snapshot written when the task was approved. */
  streak_at_completion?: number | null;
  streak_bonus_pct?: number;
  streak_bonus_points?: number;
};

export type TaskMember = {
  id: string;
  full_name: string;
  member_code: string;
  department: string;
  /** Storage path in the private `avatars` bucket; signed on read. */
  avatar_path?: string | null;
  is_leader?: boolean;
};

export type TaskFilters = {
  q: string;
  dept: string;
  priority: string;
  giver: string;
};

export const EMPTY_TASK_FILTERS: TaskFilters = {
  q: "",
  dept: "",
  priority: "",
  giver: "",
};

export const PRIORITY_TONE: Record<string, string> = {
  high: "bg-destructive/10 text-destructive",
  medium: "bg-warning-soft text-warning-foreground",
  low: "bg-primary/10 text-primary",
};

export const PRIORITY_DOT: Record<string, string> = {
  high: "bg-destructive",
  medium: "bg-warning-foreground",
  low: "bg-primary",
};

export const priorityLabel = (priority: string) => PRIORITY[priority] ?? priority;

/** Whole-day difference between a `YYYY-MM-DD` deadline and today (negative = overdue). */
export function dueDiff(due: string | null): number | null {
  if (!due) return null;
  const [year, month, day] = due.split("-").map(Number);
  if (!year || !month || !day) return null;
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const target = new Date(year, month - 1, day);
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}

/** Human deadline label: "Quá hạn 2 ngày", "Hạn hôm nay", "Còn 3 ngày". */
export function dueLabel(due: string | null, status: string): string {
  if (status === "done") return due ? `Hoàn thành · ${formatISO(due)}` : "Hoàn thành";
  const diff = dueDiff(due);
  if (diff === null) return "Không đặt hạn";
  if (diff < 0) return `Quá hạn ${-diff} ngày`;
  if (diff === 0) return "Hạn hôm nay";
  if (diff === 1) return "Còn 1 ngày";
  return `Còn ${diff} ngày`;
}

const formatISO = (iso: string) => iso.split("-").reverse().join("/");

/**
 * Footer date chip of a Kanban card. Review and done cards show when the work was actually
 * submitted / finished, red when later than the deadline and green when on time; every other
 * case (and any card without a deadline) falls back to the deadline label and tone.
 *
 * Both the label and the on-time check follow the Vietnam calendar: the label reads the day the
 * member submitted / finished, while the tone compares that same submission day with `due_on`
 * (never the day the assigner got around to reviewing). A deadline extended after it had already
 * passed is frozen as `overdue_extended` and always counts as late.
 */
export function dueBadge(task: Task): { label: string; tone: string } {
  const fallback = { label: dueLabel(task.due_on, task.status), tone: dueBadgeTone(task.due_on) };
  const isDone = task.status === "done";
  if (!isDone && task.status !== "submitted") return fallback;

  if (!task.due_on) {
    // A deadline cleared after it had already passed stays flagged as overdue.
    if (task.overdue_extended === true) {
      const labelDay = vnCalendarDay(
        isDone ? (task.completed_at ?? task.submitted_at) : task.submitted_at,
      );
      return {
        label: labelDay ? `${isDone ? "Xong" : "Nộp"} ${formatISO(labelDay)}` : "Quá hạn",
        tone: "font-medium text-destructive",
      };
    }
    // No deadline: done keeps the plain "Hoàn thành" in grey, review keeps its old label.
    return isDone ? { label: "Hoàn thành", tone: "text-muted-foreground" } : fallback;
  }
  const labelDay = vnCalendarDay(
    isDone ? (task.completed_at ?? task.submitted_at) : task.submitted_at,
  );
  if (!labelDay) {
    // Legacy row without a timestamp: no date to compare, stay neutral.
    return isDone ? { label: "Hoàn thành", tone: "text-muted-foreground" } : fallback;
  }
  const submittedDay = vnCalendarDay(task.submitted_at ?? task.completed_at) ?? labelDay;
  const late = task.overdue_extended === true || submittedDay > task.due_on;
  return {
    label: `${isDone ? "Xong" : "Nộp"} ${formatISO(labelDay)}`,
    tone: late ? "font-medium text-destructive" : "font-medium text-success",
  };
}

/** One approval inside a card: the task, its evaluation and the points it actually pays. */
export type ApprovalLine = {
  task: Task;
  evaluation: TaskStreakEvaluation;
  /** Base points the ledger will add (0 for a leader or a zero-point task). */
  basePoints: number;
  bonusPoints: number;
};

export type ApprovalPreview = {
  isLeader: boolean;
  lines: ApprovalLine[];
  basePoints: number;
  bonusPoints: number;
  totalPoints: number;
};

/**
 * Client mirror of what `review_task()` will pay when these submitted tasks are approved, in
 * order: each on-time first-try task raises the streak, so the second approval of the same member
 * is already evaluated one step higher. Leaders earn neither base nor bonus points.
 */
export function previewApprovals(
  tasks: Task[],
  assignee: { task_streak?: number; is_leader?: boolean } | undefined,
): ApprovalPreview {
  const isLeader = assignee?.is_leader === true;
  let streak = assignee?.task_streak ?? 0;
  let basePoints = 0;
  let bonusPoints = 0;

  const lines = tasks.map((task) => {
    const evaluation = evaluateTaskStreak({
      currentStreak: streak,
      dueOn: task.due_on,
      submittedAt: task.submitted_at,
      revisionCount: task.revision_count ?? 0,
      basePoints: task.points,
      overdueExtended: task.overdue_extended === true,
      isLeader,
    });
    const base = isLeader ? 0 : task.points || 0;
    basePoints += base;
    bonusPoints += evaluation.bonusPoints;
    streak = evaluation.nextStreak;
    return { task, evaluation, basePoints: base, bonusPoints: evaluation.bonusPoints };
  });

  return { isLeader, lines, basePoints, bonusPoints, totalPoints: basePoints + bonusPoints };
}

/** Copy for the approval confirm dialog and success toast (used by `approveGroup`). */
export function approveConfirmCopy(input: {
  isLeader: boolean;
  count: number;
  title: string;
  basePoints: number;
  hasStreakEligible: boolean;
}): { description: string; confirmLabel: string; successToast: string } {
  const { isLeader, count, title, basePoints, hasStreakEligible } = input;
  if (isLeader) {
    return {
      description:
        count > 1
          ? `“${title}”: ${count} báo cáo sẽ được duyệt hoàn thành (Thẻ Lãnh đạo không tích lũy điểm và chuỗi).`
          : `“${title}” sẽ được duyệt hoàn thành (Thẻ Lãnh đạo không tích lũy điểm và chuỗi).`,
      confirmLabel: "Duyệt hoàn thành",
      successToast: "Đã duyệt hoàn thành (Lãnh đạo: không tích lũy điểm)",
    };
  }
  const streakNote = hasStreakEligible
    ? " (nếu đạt chuẩn đúng hạn, hệ thống tự động cộng thêm thưởng chuỗi theo Quy chế)"
    : "";
  return {
    description:
      count > 1
        ? `“${title}”: ${count} báo cáo sẽ được duyệt và cộng tổng ${basePoints} điểm gốc${streakNote}.`
        : `“${title}” sẽ được duyệt và cộng ${basePoints} điểm gốc${streakNote}.`,
    confirmLabel: "Duyệt và cộng điểm",
    successToast: `Đã duyệt và cộng ${basePoints} điểm gốc`,
  };
}

/** Summary line for an already-approved task's streak snapshot. */
export function doneStreakCopy(
  task: Pick<
    Task,
    | "streak_at_completion"
    | "streak_bonus_pct"
    | "streak_bonus_points"
    | "points"
    | "due_on"
    | "overdue_extended"
    | "revision_count"
  >,
): string {
  if (task.streak_at_completion == null)
    return "Hoàn thành trước khi áp dụng tính năng Task Streak.";
  const streak = task.streak_at_completion;
  const pct = task.streak_bonus_pct ?? 0;
  const bonus = task.streak_bonus_points ?? 0;
  if (bonus > 0)
    return `Chuỗi x${streak} (+${pct}%) · +${bonus}đ thưởng chuỗi — tổng +${(task.points || 0) + bonus}đ.`;
  if (streak === 0 && (task.due_on !== null || task.overdue_extended))
    return "Không đạt thưởng chuỗi (nộp trễ hạn — chuỗi đặt lại về 0).";
  if (task.due_on === null) return "Nhiệm vụ không đặt hạn chót nên không tính chuỗi.";
  if ((task.revision_count ?? 0) > 0)
    return `Nhiệm vụ từng làm lại nên giữ nguyên chuỗi x${streak}, không cộng thưởng.`;
  if ((task.points || 0) <= 0) return "Nhiệm vụ 0 điểm nên không tính chuỗi.";
  return `Giữ chuỗi x${streak} — chưa tới mốc +10% (cần chuỗi x3).`;
}

/** Live streak preview sentence for an open/submitted task inside `TaskDetailModal`. */
export function liveStreakCopy(input: {
  outcome: TaskStreakOutcome;
  verb: string;
  nextStreak: number;
  bonusPct: number;
  bonusPoints: number;
  basePoints: number;
}): string {
  const { outcome, verb, nextStreak, bonusPct, bonusPoints, basePoints } = input;
  switch (outcome) {
    case "increment":
      if (bonusPct === 0)
        return `${verb}: chuỗi x${nextStreak} · +${basePoints}đ gốc (cần chuỗi x3 để bắt đầu thưởng).`;
      return `${verb}: chuỗi x${nextStreak} (+${bonusPct}%) · +${basePoints}đ gốc + ${bonusPoints}đ thưởng chuỗi.`;
    case "reset":
      return `${verb}: quá hạn → chuỗi đặt lại về 0 · vẫn nhận +${basePoints}đ gốc.`;
    case "keep_revised":
      return `${verb}: nhiệm vụ từng làm lại → giữ chuỗi x${nextStreak}, không cộng thưởng · +${basePoints}đ gốc.`;
    case "no_deadline":
      return `${verb}: không đặt hạn chót → giữ chuỗi x${nextStreak} · +${basePoints}đ gốc.`;
    case "zero_points":
      return `${verb}: nhiệm vụ 0 điểm → không tính chuỗi · chỉ nhận điểm gốc.`;
    default:
      return "";
  }
}

/** Two-letter monogram from the first and last word of a Vietnamese name. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1] ?? "") : "";
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

/* ------------------------------------------------------------------------- *
 * Kanban board model
 * ------------------------------------------------------------------------- */

/** Trim leftover `[Nhiệm vụ nhóm cùng: …]` tail so legacy card descriptions read cleanly. */
function cleanDescription(text: string) {
  return text
    .replace(/\[Nhiệm vụ nhóm cùng:[^\]]*\]/gi, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** The single member responsible for a card, with their own progress. */
export type GroupedAssignee = TaskMember & {
  taskId: string;
  status: string;
  evidenceUrl: string;
  reportNote: string;
};

/**
 * A single Kanban card. One task row per member, so every card holds exactly one
 * assignee and tracks that member's own status and evidence.
 */
export type GroupedTask = {
  id: string;
  key: string;
  title: string;
  /** Already stripped of the legacy `[Nhiệm vụ nhóm cùng…]` marker. */
  description: string;
  department: string;
  priority: string;
  due_on: string | null;
  points: number;
  status: string;
  assigned_by_name: string;
  assigned_by_note: string;
  created_at: string;
  assignees: GroupedAssignee[];
  rawTasks: Task[];
};

/* ------------------------------------------------------------------------- *
 * Related documents stored inside `tasks.description`
 * ------------------------------------------------------------------------- */

/** A reference document (brief, design file, Drive/Notion link) attached by the assigner. */
export type TaskAttachment = {
  id: string;
  title: string;
  url: string;
};

const ATTACHMENT_HEADER = /^\s*📎\s*Tài liệu liên quan\s*:?\s*$/i;
const BULLET = /^\s*[•\-*]\s+(.+)$/;
const MARKDOWN_LINK = /^\[([^\]]*)\]\((https?:\/\/[^\s)]+)\)$/;

/** Readable label for a bare URL: host + path, trimmed so chips stay on one line. */
export function shortUrl(url: string, max = 42) {
  const clean = url.replace(/^https?:\/\//i, "").replace(/\/$/, "");
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/** Safe markdown label: brackets would break the `[title](url)` syntax. */
const safeTitle = (title: string) => title.replace(/[[\]]/g, "").trim();

/**
 * Split a stored description into its prose and the related-document block, so the
 * editor shows clean text while the list renders as chips.
 *
 * Format written by `serializeDescription`:
 * ```
 * 📎 Tài liệu liên quan:
 * • [Brief chiến dịch](https://docs.google.com/…)
 * • https://drive.google.com/…
 * ```
 */
export function parseAttachments(raw: string): {
  description: string;
  attachments: TaskAttachment[];
} {
  const attachments: TaskAttachment[] = [];
  const body: string[] = [];
  let inBlock = false;

  for (const line of (raw ?? "").split(/\r?\n/)) {
    if (ATTACHMENT_HEADER.test(line)) {
      inBlock = true;
      continue;
    }

    if (inBlock) {
      const item = line.match(BULLET);
      if (item) {
        const value = item[1]!.trim();
        const link = value.match(MARKDOWN_LINK);
        if (link) {
          const url = link[2]!;
          attachments.push({
            id: `doc-${attachments.length}`,
            title: link[1]?.trim() || shortUrl(url),
            url,
          });
        } else if (/^https?:\/\//i.test(value)) {
          attachments.push({ id: `doc-${attachments.length}`, title: shortUrl(value), url: value });
        }
        continue;
      }
      if (!line.trim()) continue;
      // Anything else ends the document block and belongs to the description again.
      inBlock = false;
    }

    body.push(line);
  }

  const description = body
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return { description, attachments };
}

/** Merge prose and documents back into the single `description` column we store. */
export function serializeDescription(description: string, attachments: TaskAttachment[]) {
  const body = description.trim();
  if (attachments.length === 0) return body;

  const lines = attachments.map((doc) => {
    const title = safeTitle(doc.title);
    return `• ${title ? `[${title}](${doc.url})` : doc.url}`;
  });

  return `${body ? `${body}\n\n` : ""}📎 Tài liệu liên quan:\n${lines.join("\n")}`;
}

/** Column definition: the first column also catches tasks sent back for rework. */
export const BOARD_COLUMNS: {
  key: string;
  label: string;
  hint: string;
  statuses: string[];
  tone: string;
  accent: string;
}[] = [
  {
    key: "todo",
    label: "Chờ tiếp nhận",
    hint: "Việc mới giao hoặc cần làm lại",
    statuses: ["assigned", "revision"],
    tone: "bg-secondary text-foreground",
    accent: "border-border bg-secondary/25",
  },
  {
    key: "in_progress",
    label: "Đang thực hiện",
    hint: "Thành viên đã bắt đầu làm",
    statuses: ["in_progress"],
    tone: "bg-primary/10 text-primary",
    accent: "border-border bg-secondary/25",
  },
  {
    key: "review",
    label: "Chờ duyệt báo cáo",
    hint: "Cần Trưởng Ban nghiệm thu",
    statuses: ["submitted"],
    tone: "bg-warning-soft text-warning-foreground",
    accent: "border-warning-foreground/25 bg-warning-soft/30",
  },
  {
    key: "done",
    label: "Đã hoàn thành",
    hint: "Điểm thưởng đã cộng vào ví",
    statuses: ["done"],
    tone: "bg-success/15 text-success",
    accent: "border-border bg-secondary/25",
  },
];

function timeOf(value: { created_at?: string }) {
  const parsed = Date.parse(value.created_at ?? "");
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Map every task row to its own Kanban card (1 task → 1 card).
 *
 * A fan-out assigns one row per member, so each person's card carries a single assignee
 * and moves between columns independently: one member submitting never drags the rest
 * of the team along with them.
 */
export function groupTasks(tasks: Task[], members: TaskMember[]): GroupedTask[] {
  const memberById = new Map(members.map((m) => [m.id, m]));

  return tasks
    .map((task) => {
      const member = memberById.get(task.assignee_id);
      const assignee: GroupedAssignee = {
        id: task.assignee_id,
        full_name: member?.full_name ?? "Thành viên",
        member_code: member?.member_code ?? "—",
        department: member?.department ?? task.department,
        avatar_path: member?.avatar_path ?? null,
        taskId: task.id,
        status: task.status,
        evidenceUrl: task.evidence_url,
        reportNote: task.report_note,
      };

      return {
        id: task.id,
        key: task.id,
        title: task.title,
        description: cleanDescription(task.description),
        department: task.department,
        priority: task.priority,
        due_on: task.due_on,
        points: task.points,
        status: task.status,
        assigned_by_name: task.assigned_by_name,
        assigned_by_note: task.assigned_by_note,
        created_at: task.created_at,
        assignees: [assignee],
        rawTasks: [task],
      };
    })
    .sort((a, b) => timeOf(b) - timeOf(a));
}

/** Cards still awaiting review inside a task. */
export const submittedTasks = (group: GroupedTask) =>
  group.rawTasks.filter((task) => task.status === "submitted");

/** Who is looking at the board: auth user id (matches tasks.created_by), member id and permissions. */
export type TaskViewer = {
  userId: string;
  memberId: string | null;
  department: string | null;
  perms: MyPermissions;
};

export type TaskRights = { edit: boolean; remove: boolean; review: boolean };

export const NO_TASK_RIGHTS: TaskRights = { edit: false, remove: false, review: false };

/**
 * Client mirror of updateTask / delete_task / review_task: only the assigner (tasks.created_by)
 * or an admin, who also holds tasks.edit for the task's department. The server re-checks.
 */
export function taskRights(task: Task, viewer: TaskViewer | null): TaskRights {
  if (!viewer) return NO_TASK_RIGHTS;
  const { perms, userId, memberId, department } = viewer;
  const owner = perms.isAdmin || (!!task.created_by && task.created_by === userId);
  if (!owner || !can(perms, "tasks.edit", task.department, department)) return NO_TASK_RIGHTS;
  const open = task.status !== "done";
  return {
    edit: open,
    remove: open,
    review: task.status === "submitted" && (perms.isAdmin || task.assignee_id !== memberId),
  };
}

/** Rights for a board card: every raw row must allow the action (cards hold one row today). */
export function groupRights(group: GroupedTask, viewer: TaskViewer | null): TaskRights {
  const all = group.rawTasks.map((t) => taskRights(t, viewer));
  return {
    edit: all.length > 0 && all.every((r) => r.edit),
    remove: all.some((r) => r.remove),
    review: all.some((r) => r.review),
  };
}

export type MyTaskAction = "start" | "submit";

/** Next step the viewer can take on a task assigned to them (mirrors member_update_task). */
export function myTaskAction(task: Task, viewer: TaskViewer | null): MyTaskAction | null {
  if (!viewer?.memberId || task.assignee_id !== viewer.memberId) return null;
  if (task.status === "assigned" || task.status === "revision") return "start";
  if (task.status === "in_progress") return "submit";
  return null;
}

/** Button label: a task sent back reads "Nhận làm lại" instead of "Tiếp nhận". */
export function myActionLabel(task: Task, action: MyTaskAction): string {
  if (action === "submit") return "Nộp báo cáo";
  return task.status === "revision" ? "Nhận làm lại" : "Tiếp nhận";
}

/** Board column key ("todo" | "in_progress" | "review" | "done") that shows a status. */
export function columnOf(status: string): string | null {
  return BOARD_COLUMNS.find((c) => c.statuses.includes(status))?.key ?? null;
}

export type DropAction = "start" | "submit" | "approve" | "revise";

/**
 * What dropping a card on `targetColumn` means for this viewer. Only the moves the board already
 * offers as buttons are allowed; everything else returns null and the card snaps back.
 */
export function dropAction(
  group: GroupedTask,
  targetColumn: string,
  viewer: TaskViewer | null,
): DropAction | null {
  const task = group.rawTasks[0];
  if (!task || columnOf(task.status) === targetColumn) return null;
  const mine = myTaskAction(task, viewer);
  if (mine === "start" && targetColumn === "in_progress") return "start";
  if (mine === "submit" && targetColumn === "review") return "submit";
  if (taskRights(task, viewer).review) {
    if (targetColumn === "done") return "approve";
    if (targetColumn === "todo") return "revise";
  }
  return null;
}

/** A card is draggable only when at least one column accepts it. */
export function canDragTask(group: GroupedTask, viewer: TaskViewer | null): boolean {
  return BOARD_COLUMNS.some((c) => dropAction(group, c.key, viewer) !== null);
}

export type EvidenceInput = {
  mode: "zalo" | "link";
  link: string;
  to: string;
  when: string;
  note: string;
};

/**
 * Evidence string member_update_task accepts: an http(s) link, or "zalo:<to> | <when>".
 * Same rules as the database, so the member sees the error before the request.
 */
export function buildEvidence(
  input: EvidenceInput,
): { ok: true; evidence: string; note: string } | { ok: false; error: string } {
  const note = input.note.trim();
  if (note.length > 2000) return { ok: false, error: "Ghi chú tối đa 2.000 ký tự." };
  if (input.mode === "link") {
    const link = input.link.trim();
    if (!/^https?:\/\/\S+$/i.test(link))
      return { ok: false, error: "Link phải bắt đầu bằng http:// hoặc https://" };
    if (link.length > 500) return { ok: false, error: "Link tối đa 500 ký tự." };
    return { ok: true, evidence: link, note };
  }
  const to = input.to.trim().replace(/\|/g, "/");
  if (to.length < 2) return { ok: false, error: "Vui lòng nhập nhóm Zalo hoặc người đã nhận." };
  if (!note) return { ok: false, error: "Vui lòng ghi chú nội dung đã gửi để đối chiếu." };
  const when = input.when.trim();
  const evidence = `zalo:${to}${when ? ` | ${when}` : ""}`.slice(0, 500);
  return { ok: true, evidence, note };
}

/* ------------------------------------------------------------------------- *
 * Visual tones
 * ------------------------------------------------------------------------- */

export type DeptTone = {
  /** Card surface: border + pastel background (light) and translucent tint (dark). */
  card: string;
  /** Department hashtag pill. */
  tag: string;
};

/**
 * Fixed pastel identity for the nine official TML departments, so no two Ban ever
 * share a colour no matter how the hash falls.
 */
const EXPLICIT_DEPT_TONE: Record<string, DeptTone> = {
  // Ban Điều hành — royal indigo
  executive: {
    card: "border-indigo-200/70 bg-indigo-50/80 dark:border-indigo-400/20 dark:bg-indigo-400/10",
    tag: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  // Ban Chuyên môn – Giảng dạy — sky blue
  academic: {
    card: "border-sky-200/70 bg-sky-50/80 dark:border-sky-400/20 dark:bg-sky-400/10",
    tag: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  // Ban Thiết kế — violet purple
  design: {
    card: "border-violet-200/70 bg-violet-50/80 dark:border-violet-400/20 dark:bg-violet-400/10",
    tag: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  // Ban Truyền thông – Marketing — rose pink
  comms: {
    card: "border-rose-200/70 bg-rose-50/80 dark:border-rose-400/20 dark:bg-rose-400/10",
    tag: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  // Ban Nhân sự — warm amber
  hr: {
    card: "border-amber-200/70 bg-amber-50/80 dark:border-amber-400/20 dark:bg-amber-400/10",
    tag: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  // Ban Biên dịch – Phiên dịch — emerald green
  translation: {
    card: "border-emerald-200/70 bg-emerald-50/80 dark:border-emerald-400/20 dark:bg-emerald-400/10",
    tag: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  // Ban Podcast — artistic fuchsia
  postcard: {
    card: "border-fuchsia-200/70 bg-fuchsia-50/80 dark:border-fuchsia-400/20 dark:bg-fuchsia-400/10",
    tag: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
  },
  // Ban Tài chính – Đối ngoại — teal mint
  finance: {
    card: "border-teal-200/70 bg-teal-50/80 dark:border-teal-400/20 dark:bg-teal-400/10",
    tag: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
  },
  // Ban Công nghệ & Hệ thống — engineered cyan
  tech: {
    card: "border-cyan-200/70 bg-cyan-50/80 dark:border-cyan-400/20 dark:bg-cyan-400/10",
    tag: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  },
};

/**
 * Extended pastel fallback for new departments, ad-hoc projects and anything not
 * in the official list. Sixteen tones keep hash collisions rare.
 */
const DEPT_PALETTE: DeptTone[] = [
  {
    card: "border-sky-200/70 bg-sky-50/80 dark:border-sky-400/20 dark:bg-sky-400/10",
    tag: "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  },
  {
    card: "border-violet-200/70 bg-violet-50/80 dark:border-violet-400/20 dark:bg-violet-400/10",
    tag: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  },
  {
    card: "border-amber-200/70 bg-amber-50/80 dark:border-amber-400/20 dark:bg-amber-400/10",
    tag: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  {
    card: "border-emerald-200/70 bg-emerald-50/80 dark:border-emerald-400/20 dark:bg-emerald-400/10",
    tag: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  },
  {
    card: "border-rose-200/70 bg-rose-50/80 dark:border-rose-400/20 dark:bg-rose-400/10",
    tag: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  },
  {
    card: "border-teal-200/70 bg-teal-50/80 dark:border-teal-400/20 dark:bg-teal-400/10",
    tag: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
  },
  {
    card: "border-lime-200/70 bg-lime-50/80 dark:border-lime-400/20 dark:bg-lime-400/10",
    tag: "bg-lime-500/15 text-lime-700 dark:text-lime-300",
  },
  {
    card: "border-orange-200/70 bg-orange-50/80 dark:border-orange-400/20 dark:bg-orange-400/10",
    tag: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
  },
  {
    card: "border-blue-200/70 bg-blue-50/80 dark:border-blue-400/20 dark:bg-blue-400/10",
    tag: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  },
  {
    card: "border-purple-200/70 bg-purple-50/80 dark:border-purple-400/20 dark:bg-purple-400/10",
    tag: "bg-purple-500/15 text-purple-700 dark:text-purple-300",
  },
  {
    card: "border-pink-200/70 bg-pink-50/80 dark:border-pink-400/20 dark:bg-pink-400/10",
    tag: "bg-pink-500/15 text-pink-700 dark:text-pink-300",
  },
  {
    card: "border-yellow-200/70 bg-yellow-50/80 dark:border-yellow-400/20 dark:bg-yellow-400/10",
    tag: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-300",
  },
  {
    card: "border-indigo-200/70 bg-indigo-50/80 dark:border-indigo-400/20 dark:bg-indigo-400/10",
    tag: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
  },
  {
    card: "border-fuchsia-200/70 bg-fuchsia-50/80 dark:border-fuchsia-400/20 dark:bg-fuchsia-400/10",
    tag: "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
  },
  {
    card: "border-cyan-200/70 bg-cyan-50/80 dark:border-cyan-400/20 dark:bg-cyan-400/10",
    tag: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300",
  },
  {
    card: "border-slate-200/70 bg-slate-50/80 dark:border-slate-400/20 dark:bg-slate-400/10",
    tag: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  },
];

/**
 * Pastel identity for a department: the fixed colour of an official Ban, otherwise
 * a stable hash pick from the extended fallback palette.
 */
export function deptTone(department: string): DeptTone {
  const explicit = EXPLICIT_DEPT_TONE[department.trim().toLowerCase()];
  if (explicit) return explicit;

  let hash = 0;
  for (const char of department) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return DEPT_PALETTE[hash % DEPT_PALETTE.length]!;
}

/** Department name tag used on Kanban cards and modals (natural text, no hashtag or hyphens). */
export const deptTag = (department: string) => deptName(department);

/**
 * Deadline tint (text-only, no background pill):
 * - no due date: grey (text-muted-foreground)
 * - overdue (< 0 days): destructive (text-destructive)
 * - due within 3 days (0..3): warning (text-warning-foreground)
 * - more than 3 days out: primary (text-primary)
 */
export function dueBadgeTone(due: string | null) {
  const diff = dueDiff(due);
  if (diff === null) return "text-muted-foreground";
  if (diff < 0) return "text-destructive font-medium";
  if (diff <= 3) return "text-warning-foreground font-medium";
  return "text-primary";
}
