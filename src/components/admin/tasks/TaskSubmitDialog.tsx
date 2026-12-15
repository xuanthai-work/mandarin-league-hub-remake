import { useEffect, useMemo, useState } from "react";
import { Link2, MessageCircle, Send } from "lucide-react";

import { StreakFlame, streakVisualTier } from "@/components/StreakFlame";
import { AdminInput, AdminTextarea } from "@/components/admin/kit/AdminInput";
import { FormField } from "@/components/admin/kit/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { evaluateTaskStreak } from "@/lib/task-streak";
import { cn } from "@/lib/utils";
import { buildEvidence, type Task } from "./shared";

interface TaskSubmitDialogProps {
  /** Task being reported; `null` closes the dialog. */
  task: Task | null;
  /** The viewer's own streak from `my_task_streak()`; leaders never take part. */
  myStreak?: { task_streak: number; is_leader: boolean } | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: (evidence: string, note: string) => void;
}

type StreakHint = {
  tone: string;
  /** Streak shown next to the flame; `null` hides the flame. */
  streak: number | null;
  text: string;
};

/**
 * What today's report does to the member's streak, said before they send it. Same rules as
 * `review_task()` (through `evaluateTaskStreak`), so the promise here is the promise the
 * database keeps when the assigner approves. `submittedAt: null` means "reporting now".
 */
function streakHintFor(
  task: Task | null,
  myStreak: { task_streak: number; is_leader: boolean } | null | undefined,
): StreakHint | null {
  if (!task || !myStreak || myStreak.is_leader) return null;
  const evaluation = evaluateTaskStreak({
    currentStreak: myStreak.task_streak,
    dueOn: task.due_on,
    submittedAt: null,
    revisionCount: task.revision_count ?? 0,
    basePoints: task.points,
    overdueExtended: task.overdue_extended === true,
  });
  const tier = streakVisualTier(evaluation.nextStreak);

  if (evaluation.outcome === "increment") {
    const bonus =
      evaluation.bonusPct > 0
        ? ` (+${evaluation.bonusPct}%, dự kiến +${evaluation.bonusPoints}đ thưởng)`
        : " (cần chuỗi x3 để bắt đầu thưởng)";
    return {
      tone: cn(tier.surfaceClass, tier.textClass),
      streak: evaluation.nextStreak,
      text: `Nộp hôm nay đúng hạn → tăng chuỗi lên x${evaluation.nextStreak}${bonus}.`,
    };
  }
  if (evaluation.outcome === "keep_revised")
    return {
      tone: "border-border bg-secondary/40 text-foreground",
      streak: evaluation.nextStreak,
      text: `Nhiệm vụ từng yêu cầu làm lại — nộp kịp hạn sẽ giữ nguyên chuỗi x${evaluation.nextStreak}, không cộng thưởng chuỗi.`,
    };
  if (evaluation.outcome === "reset")
    return {
      tone: "border-destructive/30 bg-destructive/10 text-destructive",
      streak: null,
      text: `Đã quá hạn chót${task.overdue_extended ? " (gia hạn sau quá hạn)" : ""} — chuỗi sẽ đặt lại về 0 khi duyệt (vẫn nhận điểm gốc).`,
    };
  if (evaluation.outcome === "no_deadline")
    return {
      tone: "border-border bg-secondary/40 text-muted-foreground",
      streak: null,
      text: "Nhiệm vụ không đặt hạn chót — không áp dụng streak (giữ nguyên chuỗi).",
    };
  return {
    tone: "border-border bg-secondary/40 text-muted-foreground",
    streak: null,
    text: "Nhiệm vụ 0 điểm — không áp dụng streak.",
  };
}

export function TaskSubmitDialog({
  task,
  myStreak,
  busy,
  onClose,
  onConfirm,
}: TaskSubmitDialogProps) {
  const title = task?.title ?? null;
  const [mode, setMode] = useState<"zalo" | "link">("zalo");
  const [link, setLink] = useState("");
  const [to, setTo] = useState("");
  const [when, setWhen] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const hint = useMemo(() => streakHintFor(task, myStreak), [task, myStreak]);

  useEffect(() => {
    if (title) {
      setMode("zalo");
      setLink("");
      setTo("");
      setWhen("");
      setNote("");
      setErr("");
    }
  }, [title]);

  const handleSubmit = () => {
    const res = buildEvidence({ mode, link, to, when, note });
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setErr("");
    onConfirm(res.evidence, res.note);
  };

  return (
    <Dialog open={!!title} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <Send aria-hidden className="h-4 w-4 text-primary" />
            Nộp báo cáo nhiệm vụ
          </DialogTitle>
          <DialogDescription className="text-xs">
            {title
              ? `“${title}” sẽ chuyển sang Chờ duyệt báo cáo và người giao việc nhận được minh chứng của bạn.`
              : ""}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {hint && (
            <p
              className={cn(
                "flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-relaxed",
                hint.tone,
              )}
            >
              {hint.streak !== null && (
                <StreakFlame streak={hint.streak} size={16} className="mt-0.5" />
              )}
              <span>{hint.text}</span>
            </p>
          )}

          <div className="flex gap-2">
            <Button
              type="button"
              size="admin-sm"
              variant={mode === "zalo" ? "default" : "outline"}
              aria-pressed={mode === "zalo"}
              onClick={() => {
                setMode("zalo");
                setErr("");
              }}
              className="flex-1 gap-1.5"
            >
              <MessageCircle aria-hidden className="h-4 w-4" />
              Đã gửi qua Zalo
            </Button>
            <Button
              type="button"
              size="admin-sm"
              variant={mode === "link" ? "default" : "outline"}
              aria-pressed={mode === "link"}
              onClick={() => {
                setMode("link");
                setErr("");
              }}
              className="flex-1 gap-1.5"
            >
              <Link2 aria-hidden className="h-4 w-4" />
              Dán link
            </Button>
          </div>

          {mode === "link" ? (
            <FormField label="Link minh chứng" required>
              {(field) => (
                <AdminInput
                  {...field}
                  autoFocus
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://drive.google.com/…"
                  maxLength={500}
                />
              )}
            </FormField>
          ) : (
            <>
              <FormField label="Gửi tới" required>
                {(field) => (
                  <AdminInput
                    {...field}
                    autoFocus
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="VD: Nhóm Zalo Ban Thiết kế"
                    maxLength={150}
                  />
                )}
              </FormField>
              <FormField label="Thời điểm gửi">
                {(field) => (
                  <AdminInput
                    {...field}
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                    placeholder="VD: 20h ngày 7/11"
                    maxLength={80}
                  />
                )}
              </FormField>
            </>
          )}

          <div className="space-y-1.5">
            <FormField label="Ghi chú" required={mode === "zalo"}>
              {(field) => (
                <AdminTextarea
                  {...field}
                  rows={3}
                  maxLength={2000}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    mode === "zalo"
                      ? "Ghi chú nội dung đã gửi để người duyệt dễ đối chiếu…"
                      : "Ghi chú thêm (tùy chọn)…"
                  }
                  className="resize-y text-xs leading-relaxed"
                />
              )}
            </FormField>
            <span className="block text-right text-[10px] text-muted-foreground">
              {note.length.toLocaleString("vi-VN")} / 2.000 ký tự
            </span>
          </div>

          {err && (
            <p role="alert" className="text-xs text-destructive">
              {err}
            </p>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button type="button" variant="outline" size="admin" onClick={onClose} disabled={busy}>
            Hủy
          </Button>
          <Button type="button" size="admin" onClick={handleSubmit} disabled={busy}>
            {busy ? "Đang nộp…" : "Nộp báo cáo"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
