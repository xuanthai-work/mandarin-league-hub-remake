import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { can, type MyPermissions } from "@/lib/permission-catalog";
import { myPendingTasksQuery } from "@/lib/pending-tasks-query";

/** Sections that can show a red "work waiting" dot in the admin sidebar. */
export type AdminNavBadgeKey = "tasks" | "candidates" | "courses" | "feedback";
export type AdminNavBadges = Partial<Record<AdminNavBadgeKey, number>>;

export interface AdminNavBadgesInput {
  allowed: string[] | "all" | undefined;
  perms: MyPermissions | undefined;
  memberId: string | null;
}

/**
 * Counts work still waiting on the signed-in member for the four notification sections,
 * mirroring the dashboard's pending definitions and the database RLS:
 * - tasks: my `assigned`/`revision` tasks plus `submitted` tasks I may review
 * - candidates: `submitted` applications (`candidates.edit` only)
 * - courses: `pending` enrollments (`courses.edit` only)
 * - feedback: `pending` feedback (reviewers only)
 * The sidebar shows a plain red dot while a count is above zero; it clears once the work is processed.
 */
export function useAdminNavBadges({
  allowed,
  perms,
  memberId,
}: AdminNavBadgesInput): AdminNavBadges {
  const show = (slug: string) => allowed === "all" || !!allowed?.includes(slug);

  const tasksEnabled = !!memberId && show("tasks");
  const pendingTasks = useQuery({
    ...myPendingTasksQuery(memberId ?? ""),
    enabled: tasksEnabled,
    refetchOnWindowFocus: true,
  });

  const awaitingReviewEnabled =
    tasksEnabled && !!perms && (perms.isAdmin || can(perms, "tasks.edit"));
  const awaitingReview = useQuery({
    queryKey: ["nav-badge", "tasks-review", memberId],
    enabled: awaitingReviewEnabled,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      let creatorId: string | null = null;
      if (!perms?.isAdmin) {
        const { data } = await supabase.auth.getSession();
        creatorId = data.session?.user.id ?? null;
        if (!creatorId) return 0;
      }
      const base = supabase
        .from("tasks")
        .select("id", { count: "exact", head: true })
        .eq("status", "submitted");
      let query = creatorId ? base.eq("created_by", creatorId) : base;
      if (creatorId && memberId) query = query.neq("assignee_id", memberId);
      const { count, error } = await query;
      return error ? 0 : (count ?? 0);
    },
  });

  const candidates = useQuery({
    queryKey: ["nav-badge", "candidates", memberId],
    enabled: !!perms && show("candidates") && can(perms, "candidates.edit"),
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("candidate_applications")
        .select("id, application_wishes!inner(rank)", { count: "exact", head: true })
        .eq("application_wishes.status", "submitted");
      return error ? 0 : (count ?? 0);
    },
  });

  const courses = useQuery({
    queryKey: ["nav-badge", "courses", memberId],
    enabled: !!perms && show("courses") && can(perms, "courses.edit"),
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("course_enrollments")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      return error ? 0 : (count ?? 0);
    },
  });

  const feedbackEnabled = !!perms && show("feedback") && can(perms, "feedback.review");
  const feedback = useQuery({
    queryKey: ["nav-badge", "feedback", memberId],
    enabled: feedbackEnabled,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const base = supabase
        .from("feedbacks")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending");
      // A reviewer's own submission is not work waiting on them.
      const query = memberId ? base.neq("member_id", memberId) : base;
      const { count, error } = await query;
      return error ? 0 : (count ?? 0);
    },
  });

  return useMemo(() => {
    const badges: AdminNavBadges = {};
    const taskCount = (pendingTasks.data?.length ?? 0) + (awaitingReview.data ?? 0);
    if (taskCount > 0) badges.tasks = taskCount;
    if ((candidates.data ?? 0) > 0) badges.candidates = candidates.data!;
    if ((courses.data ?? 0) > 0) badges.courses = courses.data!;
    if ((feedback.data ?? 0) > 0) badges.feedback = feedback.data!;
    return badges;
  }, [pendingTasks.data, awaitingReview.data, candidates.data, courses.data, feedback.data]);
}
