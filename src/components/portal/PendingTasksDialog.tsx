import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BellRing, Clock, RotateCcw } from "lucide-react";

import { dueBadgeTone, dueLabel } from "@/components/admin/tasks/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  hasUnseenPendingTasks,
  markPendingTasksSeen,
  readSeenPendingKeys,
  summarizePendingTasks,
  type PendingMyTask,
} from "@/lib/pending-tasks-reminder";
import { deptName } from "@/lib/recruitment";
import { cn } from "@/lib/utils";

const MAX_SHOWN = 5;

interface PendingTasksDialogProps {
  open: boolean;
  tasks: PendingMyTask[];
  /** True when the user is already viewing `/admin/tasks`. */
  onTasksPage?: boolean;
  onDismiss: () => void;
  onGoToTasks: () => void;
}

/**
 * Pure presentation popup listing the member's unaccepted (`assigned`) and
 * rework (`revision`) tasks. Clicking any task card or the primary action
 * dismisses the dialog and routes straight to `/admin/tasks`.
 */
export function PendingTasksDialog({
  open,
  tasks,
  onTasksPage = false,
  onDismiss,
  onGoToTasks,
}: PendingTasksDialogProps) {
  if (tasks.length === 0) return null;

  const summary = summarizePendingTasks(tasks);
  const visible = tasks.slice(0, MAX_SHOWN);
  const overflow = tasks.length - visible.length;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onDismiss()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="max-w-lg rounded-2xl border-border/80 bg-card p-5 text-foreground shadow-xl sm:p-6"
      >
        <DialogHeader className="text-left">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <BellRing aria-hidden className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1 pr-6">
              <DialogTitle className="text-base font-bold leading-snug text-foreground">
                {summary.heading}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {summary.subtitle}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="-m-1 max-h-[308px] space-y-2 overflow-y-auto p-1">
          {visible.map((task) => {
            const isRevision = task.status === "revision";
            return (
              <Button
                key={task.id}
                type="button"
                variant="outline"
                onClick={onGoToTasks}
                className={cn(
                  "h-auto w-full flex-col items-stretch justify-start gap-1.5 whitespace-normal rounded-xl border border-border/80 bg-background/60 p-3 text-left font-normal shadow-none transition-colors hover:border-primary/50 hover:bg-accent/40 focus-visible:border-primary/60 focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-primary/50",
                  isRevision &&
                    "border-destructive/35 bg-destructive/5 hover:border-destructive/60 hover:bg-destructive/10",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      isRevision
                        ? "bg-destructive/15 text-destructive"
                        : "bg-primary/15 text-primary",
                    )}
                  >
                    {isRevision && <RotateCcw aria-hidden className="h-2.5 w-2.5" />}
                    {isRevision ? "Cần làm lại" : "Mới giao"}
                  </span>
                  <span className="rounded-md border border-gold/40 bg-gold-soft/40 px-1.5 py-0.5 text-[10px] font-bold text-primary-deep">
                    +{task.points}đ
                  </span>
                </div>

                <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground">
                  {task.title}
                </p>

                {isRevision && task.review_note.trim() && (
                  <p className="line-clamp-1 text-[11px] text-destructive">
                    Góp ý: {task.review_note.trim()}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground">
                  <span className={cn("inline-flex items-center gap-1", dueBadgeTone(task.due_on))}>
                    <Clock aria-hidden className="h-3 w-3" />
                    {dueLabel(task.due_on, task.status)}
                  </span>
                  <span aria-hidden className="text-border">
                    ·
                  </span>
                  <span>{deptName(task.department)}</span>
                  {task.assigned_by_name && (
                    <>
                      <span aria-hidden className="text-border">
                        ·
                      </span>
                      <span className="truncate">Giao bởi {task.assigned_by_name}</span>
                    </>
                  )}
                </div>
              </Button>
            );
          })}

          {overflow > 0 && (
            <p className="pt-0.5 text-center text-[11px] text-muted-foreground">
              và {overflow} nhiệm vụ khác đang chờ bạn tại trang Nhiệm vụ.
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" size="admin" onClick={onDismiss}>
            Để sau
          </Button>
          <Button type="button" size="admin" onClick={onGoToTasks} className="gap-1.5">
            {onTasksPage ? "Xem nhiệm vụ ngay" : "Đi tới trang Nhiệm vụ"}
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface PendingTasksReminderProps {
  /** Signed-in member's profile id; reminder stays disabled until known. */
  memberId: string | null;
  /** True when mounted while the user is already on `/admin/tasks`. */
  onTasksPage?: boolean;
  /** Optional trigger key (e.g. pathname) to re-check when navigating into `/admin/tasks`. */
  visitKey?: string;
}

/**
 * Queries the member's own `assigned` / `revision` tasks (RLS-scoped) and pops up
 * `PendingTasksDialog` once per session (re-opening automatically whenever a new
 * task is assigned or an existing task is sent back for revision).
 */
export function PendingTasksReminder({
  memberId,
  onTasksPage = false,
  visitKey,
}: PendingTasksReminderProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const pending = useQuery({
    queryKey: ["my-pending-tasks", memberId],
    enabled: !!memberId,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks")
        .select(
          "id, title, status, priority, due_on, points, department, assigned_by_name, review_note, created_at",
        )
        .eq("assignee_id", memberId!)
        .in("status", ["assigned", "revision"])
        .order("due_on", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) return [] as PendingMyTask[];
      return (data ?? []) as PendingMyTask[];
    },
  });

  const tasks = useMemo(() => pending.data ?? [], [pending.data]);

  // Re-fetch whenever the user navigates straight to `/admin/tasks`, so newly assigned work shows up immediately.
  useEffect(() => {
    if (memberId && onTasksPage) {
      void pending.refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch only on route transition into /admin/tasks
  }, [memberId, onTasksPage, visitKey]);

  useEffect(() => {
    if (!memberId || tasks.length === 0) {
      setOpen(false);
      return;
    }
    const seen = readSeenPendingKeys(memberId);
    if (hasUnseenPendingTasks(tasks, seen)) {
      setOpen(true);
    }
  }, [memberId, tasks]);

  const dismiss = () => {
    if (memberId) markPendingTasksSeen(memberId, tasks);
    setOpen(false);
  };

  const goToTasks = () => {
    if (memberId) markPendingTasksSeen(memberId, tasks);
    setOpen(false);
    if (!onTasksPage) {
      void navigate({ to: "/admin/tasks" });
    }
  };

  return (
    <PendingTasksDialog
      open={open}
      tasks={tasks}
      onTasksPage={onTasksPage}
      onDismiss={dismiss}
      onGoToTasks={goToTasks}
    />
  );
}
