import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { publicRecruitmentState, type PublicPeriod } from "@/lib/recruitment";
import { useVietnamToday } from "@/components/recruitment/useVietnamToday";

/**
 * Public recruitment state for the hero and the Join page. Only the announcement
 * columns are read; the query key carries the Vietnam day so the state (and the
 * countdown) flips by itself at midnight without a reload, and the server still
 * re-checks every submission.
 */
export function usePublicRecruitment() {
  const today = useVietnamToday();
  const { data } = useQuery({
    queryKey: ["public-recruitment", today],
    queryFn: async () => {
      const { data } = await supabase
        .from("recruitment_periods")
        .select("id, name, description, starts_on, ends_on, status")
        .in("status", ["open", "scheduled"])
        .gte("ends_on", today)
        .order("starts_on");
      return publicRecruitmentState((data ?? []) as PublicPeriod[], today);
    },
  });
  return { today, state: data ?? ({ kind: "none" } as const) };
}
