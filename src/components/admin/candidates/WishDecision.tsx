import { useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

import { AdminTextarea } from "@/components/admin/kit/AdminInput";
import { FormField } from "@/components/admin/kit/FormField";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { APP_STATUS, STATUS_MESSAGE_TEMPLATES, deptName } from "@/lib/recruitment";
import { cn } from "@/lib/utils";
import { STATUS_DOT, statusLabel, type CandidateWish } from "./shared";

const WISH_EDITABLE_STATUSES = [
  "submitted",
  "reviewing",
  "needs_info",
  "interview",
  "approved",
  "rejected",
] as const;

type WishDraft = { status: string; reason: string };

export function useApplicationWishes(appId: string) {
  return useQuery({
    queryKey: ["application-wishes", appId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("application_wishes")
        .select("*")
        .eq("application_id", appId)
        .order("rank");
      if (error) throw new Error(error.message);
      return (data ?? []) as CandidateWish[];
    },
  });
}

export function WishDecision({
  appId,
  appStatus,
  hasMember,
  message,
  actions,
  onSaved,
}: {
  appId: string;
  appStatus: string;
  hasMember: boolean;
  message: string;
  actions?: ReactNode;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const wishesQuery = useApplicationWishes(appId);
  const wishes = wishesQuery.data ?? [];

  const [drafts, setDrafts] = useState<Record<number, WishDraft>>({});
  const [prevStatuses, setPrevStatuses] = useState<Record<number, string>>({});
  const nextPrev: Record<number, string> = {};
  let statusChanged = false;
  for (const w of wishes) {
    nextPrev[w.rank] = w.status;
    if (prevStatuses[w.rank] !== w.status) statusChanged = true;
  }
  if (statusChanged) {
    setPrevStatuses(nextPrev);
    setDrafts((prev) => {
      const next = { ...prev };
      for (const w of wishes) {
        if (prevStatuses[w.rank] !== w.status) {
          next[w.rank] = { status: w.status, reason: prev[w.rank]?.reason ?? "" };
        }
      }
      return next;
    });
  }

  const [msg, setMsg] = useState(message);
  const [prevMessage, setPrevMessage] = useState(message);
  if (message !== prevMessage) {
    setPrevMessage(message);
    setMsg(message);
  }

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const lockedReason = hasMember
    ? "Hồ sơ đã kết nạp thành viên, không thể thay đổi nguyện vọng."
    : appStatus === "withdrawn"
      ? "Hồ sơ đã rút, không thể xét nguyện vọng."
      : null;

  const draftOf = (w: CandidateWish): WishDraft =>
    drafts[w.rank] ?? { status: w.status, reason: "" };

  const setDraft = (rank: number, baseStatus: string, patch: Partial<WishDraft>) => {
    setDrafts((prev) => {
      const cur = prev[rank] ?? { status: baseStatus, reason: "" };
      return { ...prev, [rank]: { ...cur, ...patch } };
    });
  };

  const dirtyWishes = lockedReason
    ? []
    : wishes.filter((w) => {
        const d = drafts[w.rank];
        return !!d && (d.status !== w.status || d.reason.trim() !== "");
      });
  const msgDirty = msg !== message;
  const hasChanges = dirtyWishes.length > 0 || msgDirty;
  const pendingParts = [
    ...dirtyWishes.map((w) => `NV${w.rank}`),
    ...(msgDirty ? ["lời nhắn"] : []),
  ];

  const save = async () => {
    setBusy(true);
    setErr(null);
    setSaved(false);
    let anyWritten = false;
    let firstError: string | null = null;

    for (const w of dirtyWishes) {
      const d = draftOf(w);
      const { error } = await supabase.rpc("set_wish_status", {
        _app: appId,
        _rank: w.rank,
        _status: d.status,
        _note: d.reason,
      });
      if (error) {
        firstError = error.message;
        break;
      }
      anyWritten = true;
      setDrafts((prev) => ({ ...prev, [w.rank]: { status: d.status, reason: "" } }));
    }

    if (!firstError && msgDirty) {
      const { error } = await supabase
        .from("candidate_applications")
        .update({ candidate_message: msg.slice(0, 1500) })
        .eq("id", appId);
      if (error) firstError = error.message;
      else anyWritten = true;
    }

    if (anyWritten) {
      qc.invalidateQueries({ queryKey: ["application-wishes", appId] });
      onSaved();
    }
    if (firstError) {
      setErr(firstError);
    } else if (anyWritten) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
    setBusy(false);
  };

  return (
    <section className="space-y-4 rounded-xl border border-border p-3">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Xét duyệt theo nguyện vọng
        </h3>
        <p className="mt-1 text-[11px] text-muted-foreground">
          Người xử lý được ghi tự động theo tài khoản đang đăng nhập. Trạng thái chung của hồ sơ chỉ
          chuyển sang chấp thuận khi mọi nguyện vọng đã có kết quả.
        </p>
      </div>

      {wishesQuery.isLoading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Đang tải nguyện vọng…
        </div>
      ) : wishesQuery.error ? (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {(wishesQuery.error as Error).message}
        </p>
      ) : wishes.length === 0 ? (
        <p className="text-xs text-muted-foreground">Chưa có nguyện vọng nào.</p>
      ) : wishes.length === 1 ? (
        <WishPanel
          wish={wishes[0]!}
          draft={draftOf(wishes[0]!)}
          lockedReason={lockedReason}
          busy={busy}
          onChange={(patch) => setDraft(wishes[0]!.rank, wishes[0]!.status, patch)}
        />
      ) : (
        <Tabs defaultValue={String(wishes[0]!.rank)}>
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1.5 p-1.5 [&>[data-slot=sliding-pill]]:bg-card [&>[data-slot=sliding-pill]]:shadow-sm [&>[data-slot=sliding-pill]]:ring-2 [&>[data-slot=sliding-pill]]:ring-primary">
            {wishes.map((w) => (
              <TabsTrigger
                key={w.rank}
                value={String(w.rank)}
                className="group/wish-tab h-auto min-w-0 flex-1 basis-[calc(50%-0.25rem)] flex-col items-start gap-0.5 whitespace-normal px-2.5 py-2 text-left text-xs text-muted-foreground group-data-[pill=off]/tabs:data-[state=active]:bg-card group-data-[pill=off]/tabs:data-[state=active]:ring-2 group-data-[pill=off]/tabs:data-[state=active]:ring-primary"
              >
                <span className="font-medium group-data-[state=active]/wish-tab:font-semibold group-data-[state=active]/wish-tab:text-primary-deep">
                  NV{w.rank} · {deptName(w.department)}
                </span>
                <span className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    className={cn(
                      "mt-1 h-2 w-2 shrink-0 rounded-full",
                      STATUS_DOT[w.status] ?? "bg-muted-foreground/50",
                    )}
                  />
                  <span className="min-w-0">
                    {statusLabel(w.status)}{" "}
                    <span className="whitespace-nowrap">· {w.position}</span>
                  </span>
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          {wishes.map((w) => (
            <TabsContent
              key={w.rank}
              value={String(w.rank)}
              forceMount
              className="mt-3 data-[state=inactive]:hidden"
            >
              <WishPanel
                wish={w}
                draft={draftOf(w)}
                lockedReason={lockedReason}
                busy={busy}
                showHeader={false}
                onChange={(patch) => setDraft(w.rank, w.status, patch)}
              />
            </TabsContent>
          ))}
        </Tabs>
      )}

      <div className="space-y-2 border-t border-border pt-3">
        <FormField label="Lời nhắn gửi ứng viên (hiển thị khi tra cứu)">
          {(field) => (
            <AdminTextarea
              {...field}
              rows={3}
              maxLength={1500}
              disabled={busy}
              className="border-gold/50"
              placeholder="VD: Bạn vui lòng mở quyền xem Google Drive của CV và phản hồi về hr@themandarinleague.com"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
            />
          )}
        </FormField>
        {STATUS_MESSAGE_TEMPLATES[appStatus] && (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="link"
              size="admin-sm"
              disabled={busy}
              className="h-auto px-0 text-[11px] underline"
              onClick={() => setMsg(STATUS_MESSAGE_TEMPLATES[appStatus] ?? "")}
            >
              Điền mẫu câu chuẩn
            </Button>
          </div>
        )}
      </div>

      <div className="space-y-2">
        {pendingParts.length > 0 && (
          <p className="text-xs text-muted-foreground">Sẽ lưu: {pendingParts.join(", ")}</p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="admin"
            loading={busy}
            disabled={!hasChanges || busy}
            onClick={save}
          >
            Lưu thay đổi
          </Button>
          {actions}
          {saved && <span className="text-xs font-medium text-success">Đã lưu thay đổi</span>}
        </div>
        {err && (
          <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>
        )}
      </div>
    </section>
  );
}

function WishPanel({
  wish,
  draft,
  lockedReason,
  busy,
  showHeader = true,
  onChange,
}: {
  wish: CandidateWish;
  draft: WishDraft;
  lockedReason: string | null;
  busy: boolean;
  showHeader?: boolean;
  onChange: (patch: Partial<WishDraft>) => void;
}) {
  const locked = !!lockedReason;

  return (
    <div className="space-y-2.5">
      {showHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-2.5 py-2 text-xs">
          <span className="font-medium text-foreground">
            NV{wish.rank}: {deptName(wish.department)}
          </span>
          <span className="text-muted-foreground">Chức vụ: {wish.position}</span>
        </div>
      )}

      {lockedReason && (
        <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          {lockedReason}
        </p>
      )}

      <Select
        value={draft.status}
        onValueChange={(status) => onChange({ status })}
        disabled={locked || busy}
      >
        <SelectTrigger
          aria-label={`Trạng thái NV${wish.rank}`}
          className="h-9 w-full rounded-lg border-input text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          {draft.status === "closed" && (
            <SelectItem value="closed" disabled className="text-xs">
              <span className="flex w-full items-center gap-2">
                <span className="h-2 w-2 shrink-0 rounded-full bg-muted-foreground/50" />
                <span>{statusLabel("closed")}</span>
              </span>
            </SelectItem>
          )}
          {WISH_EDITABLE_STATUSES.map((key) => (
            <SelectItem key={key} value={key} className="text-xs">
              <span className="flex w-full items-center gap-2">
                <span
                  className={cn(
                    "h-2 w-2 shrink-0 rounded-full",
                    STATUS_DOT[key] ?? "bg-muted-foreground/50",
                  )}
                />
                <span>{APP_STATUS[key]}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <FormField label="Lý do (chỉ nội bộ)">
        {(field) => (
          <AdminTextarea
            {...field}
            rows={2}
            disabled={locked || busy}
            placeholder="Lý do / ghi chú cho lần xử lý nguyện vọng này (không bắt buộc)"
            value={draft.reason}
            onChange={(e) => onChange({ reason: e.target.value })}
          />
        )}
      </FormField>
    </div>
  );
}
