import { useState } from "react";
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
import { APP_STATUS, deptName } from "@/lib/recruitment";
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
  onSaved,
}: {
  appId: string;
  appStatus: string;
  hasMember: boolean;
  onSaved: () => void;
}) {
  const wishesQuery = useApplicationWishes(appId);
  const wishes = wishesQuery.data ?? [];

  const lockedReason = hasMember
    ? "Hồ sơ đã kết nạp thành viên, không thể thay đổi nguyện vọng."
    : appStatus === "withdrawn"
      ? "Hồ sơ đã rút, không thể xét nguyện vọng."
      : null;

  return (
    <section className="rounded-xl border border-border p-3">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        Xét duyệt theo nguyện vọng
      </h3>
      <p className="mt-1 text-[11px] text-muted-foreground">
        Người xử lý được ghi tự động theo tài khoản đang đăng nhập. Trạng thái chung của hồ sơ chỉ
        chuyển sang chấp thuận khi mọi nguyện vọng đã có kết quả.
      </p>

      {wishesQuery.isLoading ? (
        <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          Đang tải nguyện vọng…
        </div>
      ) : wishesQuery.error ? (
        <p className="mt-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {(wishesQuery.error as Error).message}
        </p>
      ) : wishes.length === 0 ? (
        <p className="mt-2 text-xs text-muted-foreground">Chưa có nguyện vọng nào.</p>
      ) : wishes.length === 1 ? (
        <div className="mt-3">
          <WishPanel
            key={`${appId}-${wishes[0]!.rank}`}
            appId={appId}
            wish={wishes[0]!}
            lockedReason={lockedReason}
            onSaved={onSaved}
          />
        </div>
      ) : (
        <Tabs defaultValue={String(wishes[0]!.rank)} className="mt-3">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-1">
            {wishes.map((w) => (
              <TabsTrigger
                key={w.rank}
                value={String(w.rank)}
                className="h-auto min-w-0 flex-1 basis-[calc(50%-0.25rem)] flex-col items-start gap-0.5 whitespace-normal px-2.5 py-1.5 text-left text-xs"
              >
                <span className="font-medium text-foreground">
                  NV{w.rank} · {deptName(w.department)}
                </span>
                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span
                    className={cn(
                      "h-2 w-2 shrink-0 rounded-full",
                      STATUS_DOT[w.status] ?? "bg-muted-foreground/50",
                    )}
                  />
                  <span>{statusLabel(w.status)}</span>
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
                key={`${appId}-${w.rank}`}
                appId={appId}
                wish={w}
                lockedReason={lockedReason}
                onSaved={onSaved}
              />
            </TabsContent>
          ))}
        </Tabs>
      )}
    </section>
  );
}

function WishPanel({
  appId,
  wish,
  lockedReason,
  onSaved,
}: {
  appId: string;
  wish: CandidateWish;
  lockedReason: string | null;
  onSaved: () => void;
}) {
  const qc = useQueryClient();
  const [status, setStatus] = useState(wish.status);
  const [prevWishStatus, setPrevWishStatus] = useState(wish.status);
  if (wish.status !== prevWishStatus) {
    setPrevWishStatus(wish.status);
    setStatus(wish.status);
  }

  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const locked = !!lockedReason;

  const save = async () => {
    setBusy(true);
    setErr(null);
    setSaved(false);
    const { error } = await supabase.rpc("set_wish_status", {
      _app: appId,
      _rank: wish.rank,
      _status: status,
      _note: reason,
    });
    if (error) {
      setErr(error.message);
    } else {
      setReason("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      qc.invalidateQueries({ queryKey: ["application-wishes", appId] });
      onSaved();
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/40 px-2.5 py-2 text-xs">
        <span className="font-medium text-foreground">
          NV{wish.rank}: {deptName(wish.department)}
        </span>
        <span className="text-muted-foreground">Chức vụ: {wish.position}</span>
      </div>

      {lockedReason && (
        <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
          {lockedReason}
        </p>
      )}

      <Select value={status} onValueChange={setStatus} disabled={locked || busy}>
        <SelectTrigger
          aria-label={`Trạng thái NV${wish.rank}`}
          className="h-9 w-full rounded-lg border-input text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="rounded-xl">
          {status === "closed" && (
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
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </FormField>

      <div className="flex items-center gap-2">
        <Button type="button" size="admin" loading={busy} disabled={locked || busy} onClick={save}>
          Lưu nguyện vọng
        </Button>
        {saved && <span className="text-xs font-medium text-success">Đã lưu nguyện vọng</span>}
      </div>

      {err && (
        <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{err}</p>
      )}
    </div>
  );
}
