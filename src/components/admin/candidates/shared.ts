import type { StatusTone } from "@/components/admin/kit/StatusPill";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { APP_STATUS, type Choice } from "@/lib/recruitment";

/** Row types are taken from the generated Supabase schema so the UI never drifts from the table. */
export type CandidateApp = Database["public"]["Tables"]["candidate_applications"]["Row"];
/** Safe profile columns from candidate_profiles(): no internal note, candidate message or AI summary. */
export type CandidateProfile =
  Database["public"]["Functions"]["candidate_profiles"]["Returns"][number];
export type CandidateHistory = Database["public"]["Tables"]["application_status_history"]["Row"];
export type CandidateWish = Database["public"]["Tables"]["application_wishes"]["Row"];
export type CandidateQuestion = { id: string; prompt: string; kind: string };
export type CandidatePeriod = { id: string; name: string };

export type WishSummary = { rank: number; status: string };
export type CandidateListItem = CandidateProfile & { application_wishes?: WishSummary[] };

export type CandidateFilters = {
  q: string;
  period: string;
  dept: string;
  position: string;
  status: string;
};

export const EMPTY_FILTERS: CandidateFilters = {
  q: "",
  period: "",
  dept: "",
  position: "",
  status: "",
};

/** Positions shown in the filter dropdown; mirrors `positionsFor()` across every department. */
export const POSITION_FILTERS = [
  "Co-founder",
  "Thư ký",
  "Trưởng Ban",
  "Phó Ban",
  "Thành viên",
  "Cố vấn chuyên môn",
];

export const choicesOf = (app: CandidateProfile): Choice[] => (app.choices ?? []) as Choice[];

export const answersOf = (app: CandidateProfile): Record<string, string | string[]> =>
  (app.answers ?? {}) as Record<string, string | string[]>;

export function wishStatus(app: CandidateListItem, rank: number): string | undefined {
  return app.application_wishes?.find((w) => w.rank === rank)?.status;
}

export function hasAnyStatus(app: CandidateListItem, statuses: string[]): boolean {
  const wishes = app.application_wishes;
  if (wishes && wishes.length > 0) return wishes.some((w) => statuses.includes(w.status));
  return statuses.includes(app.status);
}

export function matchesStatusAndDept(
  app: CandidateListItem,
  status: string,
  dept: string,
): boolean {
  if (!status && !dept) return true;
  const choices = choicesOf(app);
  const wishes = app.application_wishes;
  const hasWishes = !!wishes && wishes.length > 0;

  if (status && dept) {
    return hasWishes
      ? choices.some((c, i) => c.department === dept && wishStatus(app, i + 1) === status)
      : choices.some((c) => c.department === dept) && app.status === status;
  }
  if (status) {
    return hasWishes ? wishes.some((w) => w.status === status) : app.status === status;
  }
  return choices.some((c) => c.department === dept);
}

export function statusLabel(status: string | null | undefined) {
  if (!status) return "—";
  if (status === "closed") return "Đã đóng";
  return APP_STATUS[status] ?? status;
}

/** Tone of each application status, shared by the table pill and the dossier drawer. */
export const APP_STATUS_TONE: Record<string, StatusTone> = {
  submitted: "warning",
  needs_info: "warning",
  reviewing: "info",
  interview: "gold",
  approved: "success",
  rejected: "danger",
  withdrawn: "neutral",
  closed: "neutral",
};

export const STATUS_DOT: Record<string, string> = {
  submitted: "bg-warning-foreground",
  needs_info: "bg-warning-foreground",
  reviewing: "bg-primary",
  interview: "bg-gold",
  approved: "bg-success",
  rejected: "bg-destructive",
  withdrawn: "bg-muted-foreground/50",
  closed: "bg-muted-foreground/50",
};

/** Two-letter monogram from the first and last word of a Vietnamese name. */
export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1] ?? "") : "";
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export const formatDate = (iso: string | null | undefined) =>
  iso ? iso.split("-").reverse().join("/") : "—";

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

/** Signed-in admins read CV attachments through a short-lived signed URL, never a public link. */
export async function openStorageFile(path: string) {
  const { data } = await supabase.storage.from("applications").createSignedUrl(path, 300);
  if (data?.signedUrl) window.open(data.signedUrl, "_blank", "noopener");
}
