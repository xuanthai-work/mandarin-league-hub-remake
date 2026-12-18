import { supabase } from "@/integrations/supabase/client";
import type { PendingMyTask } from "./pending-tasks-reminder";

/**
 * Shared query for the signed-in member's tasks waiting on them (`assigned` / `revision`).
 * Both the reminder dialog and the admin sidebar badge read this same cache entry.
 */
export function myPendingTasksQuery(memberId: string) {
  return {
    queryKey: ["my-pending-tasks", memberId] as const,
    queryFn: async (): Promise<PendingMyTask[]> => {
      const { data, error } = await supabase
        .from("tasks")
        .select(
          "id, title, status, priority, due_on, points, department, assigned_by_name, review_note, created_at",
        )
        .eq("assignee_id", memberId)
        .in("status", ["assigned", "revision"])
        .order("due_on", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) return [];
      return (data ?? []) as PendingMyTask[];
    },
  };
}
