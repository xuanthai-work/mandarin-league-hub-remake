-- File chỉ đọc (read-only), không thay đổi schema hay dữ liệu.
-- Dùng để xác nhận các migration 0093, 0094, 0095 đã chạy trên môi trường.
-- Mỗi cột phải trả về `true`; nếu cột nào là `false`, hãy chạy migration tương ứng
-- theo thứ tự 0093 → 0094 → 0095 rồi chạy lại file này:
--   - m0093_members, m0093_tasks, m0093_rpc, m0093_review → 0093
--   - m0094 → 0094 (leaderboard không còn cột chuỗi)
--   - m0095 → 0095 (trigger quá hạn bỏ qua task submitted/done)

SELECT
  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='members' AND column_name IN ('task_streak','best_task_streak')) = 2 AS m0093_members,
  (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='tasks' AND column_name IN ('revision_count','overdue_extended','streak_at_completion','streak_bonus_pct','streak_bonus_points')) = 5 AS m0093_tasks,
  to_regprocedure('public.my_task_streak()') IS NOT NULL AS m0093_rpc,
  COALESCE(pg_get_functiondef(to_regprocedure('public.review_task(uuid,boolean,text)')) LIKE '%_task_streak_bonus_pct%', false) AS m0093_review,
  COALESCE(pg_get_function_result(to_regprocedure('public.points_leaderboard()')) NOT LIKE '%task_streak%', false) AS m0094,
  COALESCE(pg_get_functiondef(to_regprocedure('public._tasks_track_overdue_extension()')) LIKE '%NOT IN (''submitted'', ''done'')%', false) AS m0095;
