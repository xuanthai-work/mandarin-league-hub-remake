import { useAutoAnimate } from "@formkit/auto-animate/react";
import { ChevronRight, FileText, Search } from "lucide-react";

import { AdminTable, AdminTableRow, type AdminColumn } from "@/components/admin/kit/AdminTable";
import { EmptyState } from "@/components/admin/kit/EmptyState";
import { Button } from "@/components/ui/button";
import { deptName } from "@/lib/recruitment";
import { cn } from "@/lib/utils";
import {
  STATUS_DOT,
  choicesOf,
  formatDateTime,
  initials,
  statusLabel,
  wishStatus,
  type CandidateListItem,
} from "./shared";

interface CandidateTableViewProps {
  apps: CandidateListItem[];
  onOpen: (app: CandidateListItem) => void;
  onOpenCv: (path: string) => void;
}

const COLUMNS: AdminColumn[] = [
  { key: "candidate", label: "Ứng viên", className: "w-[230px]" },
  { key: "choices", label: "Nguyện vọng" },
  { key: "status", label: "Trạng thái", className: "w-[170px]" },
  { key: "date", label: "Ngày nộp", className: "w-[130px]" },
  { key: "actions", label: "Thao tác", srOnly: true, className: "w-20 text-right" },
];

function StatusDotLabel({ status }: { status: string }) {
  return (
    <div className="flex items-center gap-1.5 whitespace-nowrap text-xs leading-snug text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          "h-1.5 w-1.5 shrink-0 rounded-full",
          STATUS_DOT[status] ?? "bg-muted-foreground/50",
        )}
      />
      <span>{statusLabel(status)}</span>
    </div>
  );
}

function AspirationList({ app }: { app: CandidateListItem }) {
  const choices = choicesOf(app);
  if (choices.length === 0) {
    return (
      <div className="grid grid-cols-[minmax(0,1fr)_138px] items-start">
        <span className="pr-4 text-xs text-muted-foreground">—</span>
        <StatusDotLabel status={app.status} />
      </div>
    );
  }
  const hasWishes = !!app.application_wishes && app.application_wishes.length > 0;
  return (
    <div className="space-y-1.5">
      {choices.map((c, i) => {
        const rowStatus = hasWishes ? wishStatus(app, i + 1) : i === 0 ? app.status : undefined;
        return (
          <div
            key={`${c.position_id}-${i}`}
            className="grid grid-cols-[minmax(0,1fr)_138px] items-start"
          >
            <div className="flex min-w-0 items-start gap-1.5 pr-4">
              <span className="shrink-0 self-start rounded-md bg-secondary/70 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
                NV{i + 1}
              </span>
              <div
                className="min-w-0 flex-1 text-xs leading-snug text-foreground"
                title={`${deptName(c.department)} · ${c.position}`}
              >
                {deptName(c.department)} <span className="whitespace-nowrap">· {c.position}</span>
              </div>
            </div>
            {rowStatus ? <StatusDotLabel status={rowStatus} /> : <span />}
          </div>
        );
      })}
    </div>
  );
}

export function CandidateTableView({ apps, onOpen, onOpenCv }: CandidateTableViewProps) {
  const [tableBodyRef] = useAutoAnimate<HTMLTableSectionElement>();

  if (apps.length === 0) {
    return (
      <EmptyState
        icon={Search}
        title="Không tìm thấy hồ sơ phù hợp"
        description="Thử xóa bộ lọc hoặc tìm bằng tên, email, số điện thoại, mã hồ sơ."
      />
    );
  }

  return (
    <AdminTable columns={COLUMNS} minWidth="min-w-[1000px]" bodyRef={tableBodyRef}>
      {apps.map((app) => (
        <AdminTableRow key={app.id} onOpen={() => onOpen(app)}>
          <td className="px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                {initials(app.full_name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-foreground">{app.full_name}</p>
                <p className="font-mono text-[11px] text-muted-foreground">{app.code}</p>
              </div>
            </div>
          </td>
          <td colSpan={2} className="px-4 py-3">
            <AspirationList app={app} />
          </td>
          <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
            {formatDateTime(app.created_at)}
          </td>
          <td className="px-4 py-3">
            <div className="flex items-center justify-end gap-1">
              {app.cv_path && (
                <Button
                  type="button"
                  variant="outline"
                  size="admin-icon"
                  title="Xem nhanh CV"
                  aria-label={`Xem CV của ${app.full_name}`}
                  onClick={() => onOpenCv(app.cv_path ?? "")}
                  className="text-muted-foreground hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                >
                  <FileText aria-hidden />
                </Button>
              )}
              <ChevronRight aria-hidden className="h-4 w-4 text-muted-foreground" />
            </div>
          </td>
        </AdminTableRow>
      ))}
    </AdminTable>
  );
}
