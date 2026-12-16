import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence } from "motion/react";
import { RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AdminDrawer } from "@/components/admin/kit/AdminDrawer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ContentDiffList } from "@/components/admin/content/ContentDiffList";
import { auditBaseline, describeChanges, type FieldChange } from "@/lib/site-content-fields";
import { AdminTable, AdminTableRow, type AdminColumn } from "@/components/admin/kit/AdminTable";
import { StatusPill } from "@/components/admin/kit/StatusPill";

export interface ContentHistoryProps {
  onRestore: (key: "home" | "site", data: unknown) => void;
}

type ActionScope = "important" | "all";

type AuditLogRow = {
  id: string;
  created_at: string;
  content_key: string;
  action: string;
  actor_name: string | null;
  old_data: unknown;
  new_data: unknown;
};

type EnrichedRow = {
  row: AuditLogRow;
  index: number;
  baseline: { before: unknown; title: string };
  changes: FieldChange[];
};

const ACTION_LABEL: Record<string, string> = {
  publish: "Xuất bản",
  save_draft: "Lưu nháp",
  create: "Tạo mới",
};

const KEY_LABEL: Record<string, string> = {
  home: "Trang chủ & Trang điều hướng",
  site: "Liên hệ & Mạng xã hội",
};

const HISTORY_COLS: AdminColumn[] = [
  { key: "time", label: "Thời gian", className: "w-[170px]" },
  { key: "key", label: "Mục" },
  { key: "action", label: "Thao tác", className: "w-[140px]" },
  { key: "actor", label: "Người thực hiện", className: "w-[180px]" },
  { key: "changes", label: "Thay đổi", className: "w-[100px]" },
];

export function ContentHistory({ onRestore }: ContentHistoryProps) {
  const [filter, setFilter] = useState<"all" | "home" | "site">("all");
  const [actionScope, setActionScope] = useState<ActionScope>("important");
  const [selectedItem, setSelectedItem] = useState<EnrichedRow | null>(null);

  const q = useQuery({
    queryKey: ["content-audit", actionScope],
    queryFn: async () => {
      let query = supabase
        .from("content_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100);
      if (actionScope === "important") query = query.in("action", ["publish", "create"]);
      return (await query).data ?? [];
    },
  });

  const enrichedRows = useMemo(() => {
    const rawRows = (q.data ?? []) as AuditLogRow[];
    return rawRows
      .map((row, index) => {
        if (row.content_key !== "home" && row.content_key !== "site") return null;
        const baseline = auditBaseline(rawRows, index);
        const changes = describeChanges(
          row.content_key as "home" | "site",
          baseline.before,
          row.new_data,
        );
        return { row, index, baseline, changes };
      })
      .filter((item): item is EnrichedRow => item !== null);
  }, [q.data]);

  const filteredRows = useMemo(() => {
    if (filter === "all") return enrichedRows;
    return enrichedRows.filter((item) => item.row.content_key === filter);
  }, [enrichedRows, filter]);

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-52">
          <Select value={filter} onValueChange={(v) => setFilter(v as "all" | "home" | "site")}>
            <SelectTrigger className="w-full bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tất cả mục</SelectItem>
              <SelectItem value="home">Trang chủ & Trang điều hướng</SelectItem>
              <SelectItem value="site">Liên hệ & Mạng xã hội</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="w-52">
          <Select value={actionScope} onValueChange={(v) => setActionScope(v as ActionScope)}>
            <SelectTrigger className="w-full bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="important">Xuất bản & tạo mới</SelectItem>
              <SelectItem value="all">Tất cả thao tác (gồm lưu nháp)</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Table */}
      <AdminTable
        columns={HISTORY_COLS}
        minWidth="min-w-[680px]"
        isEmpty={q.isLoading || filteredRows.length === 0}
        emptyMessage={
          q.isLoading
            ? "Đang tải…"
            : actionScope === "important"
              ? "Chưa có lần xuất bản nào. Chọn “Tất cả thao tác” để xem cả bản nháp."
              : "Chưa có thay đổi."
        }
      >
        {filteredRows.map((item) => {
          const { row, changes } = item;
          const isPublish = row.action === "publish";

          return (
            <AdminTableRow key={row.id} onOpen={() => setSelectedItem(item)}>
              <td className="p-3 text-xs tabular-nums text-muted-foreground">
                {new Date(row.created_at).toLocaleString("vi-VN")}
              </td>
              <td className="p-3 font-medium text-foreground">
                {KEY_LABEL[row.content_key] ?? row.content_key}
              </td>
              <td className="p-3">
                <StatusPill dot={false} tone={isPublish ? "info" : "neutral"}>
                  {ACTION_LABEL[row.action] ?? row.action}
                </StatusPill>
              </td>
              <td className="p-3 text-muted-foreground">{row.actor_name || "—"}</td>
              <td className="p-3 text-foreground tabular-nums">
                {changes.length > 0 ? `${changes.length} ô` : "—"}
              </td>
            </AdminTableRow>
          );
        })}
      </AdminTable>

      {/* Drawer */}
      <AnimatePresence>
        {selectedItem && (
          <AdminDrawer
            title="Chi tiết thay đổi"
            width="lg"
            bodyClassName="space-y-4"
            onClose={() => setSelectedItem(null)}
            subtitle={
              <div className="flex flex-wrap items-center gap-2 whitespace-normal">
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    selectedItem.row.action === "publish"
                      ? "bg-primary/10 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {ACTION_LABEL[selectedItem.row.action] ?? selectedItem.row.action}
                </span>
                <span>·</span>
                <span>
                  {KEY_LABEL[selectedItem.row.content_key] ?? selectedItem.row.content_key}
                </span>
                <span>·</span>
                <span className="tabular-nums">
                  {new Date(selectedItem.row.created_at).toLocaleString("vi-VN")}
                </span>
                <span>·</span>
                <span>{selectedItem.row.actor_name || "—"}</span>
              </div>
            }
            footer={
              <div className="w-full space-y-2">
                <Button
                  size="admin-lg"
                  className="w-full"
                  disabled={!selectedItem.row.new_data}
                  onClick={() => {
                    onRestore(
                      selectedItem.row.content_key as "home" | "site",
                      selectedItem.row.new_data,
                    );
                    setSelectedItem(null);
                  }}
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Nạp bản này vào trình sửa
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Chỉ nạp vào ô sửa; nội dung sẽ tự động lưu. Bấm Xuất bản để đưa lên website.
                </p>
              </div>
            }
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {selectedItem.baseline.title}
            </h3>
            <ContentDiffList changes={selectedItem.changes} />
          </AdminDrawer>
        )}
      </AnimatePresence>
    </div>
  );
}
