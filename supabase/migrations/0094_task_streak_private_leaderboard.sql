-- TASK-GE-253: Task streaks are private to each member.
-- A member reads only their own streak via `my_task_streak()` / `my_account()`,
-- so `points_leaderboard()` returns the 7 columns from 0079 without exposing
-- other members' `task_streak` / `best_task_streak`.

DROP FUNCTION IF EXISTS public.points_leaderboard();

CREATE OR REPLACE FUNCTION public.points_leaderboard()
RETURNS TABLE(
  id uuid,
  full_name text,
  member_code text,
  department text,
  "position" text,
  contribution_points int,
  avatar_path text
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.full_name, m.member_code, m.department, m.position, m.contribution_points, m.avatar_path
  FROM public.members m
  JOIN public.member_accounts a ON a.member_id = m.id AND a.account_status = 'active'
  WHERE m.status = 'active'
    AND NOT m.is_leader
    AND (public.is_admin() OR EXISTS (SELECT 1 FROM public.my_active_member()))
  ORDER BY m.contribution_points DESC, m.full_name
$$;

REVOKE ALL ON FUNCTION public.points_leaderboard() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.points_leaderboard() TO authenticated;

-- Kiểm tra sau khi chạy:
-- SELECT column_name FROM information_schema.columns WHERE false;
-- SELECT id, full_name, contribution_points, avatar_path FROM public.points_leaderboard() LIMIT 5;
