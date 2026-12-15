# TASK-GE-250-TASK-STREAK-DB-AND-ENGINE

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Xây dựng nền tảng Database (migration `0093_task_streak_bonus.sql`) và module tính toán thuần TypeScript (`src/lib/task-streak.ts`) cho tính năng **Task Streak** theo Quy chế đánh giá đóng góp và xếp bậc thành viên TML v2.0 / v2.1 (Điều 2.2). Đây là Atomic Task 1 / 3 (trước UI Trang Nhiệm vụ `TASK-GE-251` và UI Điểm đóng góp / Bảng xếp hạng `TASK-GE-252`).

## Thay đổi

- `supabase/migrations/0093_task_streak_bonus.sql`:
  - Thêm cột `members.task_streak`, `members.best_task_streak`, `tasks.revision_count`, `tasks.overdue_extended`, `tasks.streak_at_completion`, `tasks.streak_bonus_pct`, `tasks.streak_bonus_points`.
  - Thêm trigger `tasks_track_overdue_extension` khóa bất biến cờ `overdue_extended` nếu `due_on` bị dời muộn hơn hoặc xóa về `NULL` sau khi đã quá hạn theo lịch Việt Nam (`Asia/Ho_Chi_Minh`).
  - Cập nhật `_guard_member_write()` chặn client ghi trực tiếp `task_streak` / `best_task_streak`.
  - Thêm helper `_task_streak_bonus_pct()` và `_task_streak_bonus_points()` (dùng `::numeric` trong `round()` để `5đ × 50% = 2.5 → +3đ`, tối thiểu `+1đ`).
  - Cập nhật `_apply_points()` bỏ qua cả `kind = 'streak'` với Thẻ Lãnh đạo (`is_leader`).
  - Cập nhật `review_task()`: tăng `revision_count` khi yêu cầu làm lại; khóa `members ... FOR UPDATE`, xử lý đủ 6 nhánh (lãnh đạo, quá hạn/`overdue_extended`, không hạn chót, từng làm lại đúng hạn, 0 điểm, đạt chuẩn), lưu snapshot lên `tasks` và ghi 2 dòng append-only `point_transactions` (`task` + `streak`).
  - Thêm RPC `my_task_streak()` và cập nhật `points_leaderboard()` trả thêm `task_streak`, `best_task_streak` (giữ nguyên `avatar_path` và lọc `NOT m.is_leader`).
- `src/lib/task-streak.ts`: mirror thuần TypeScript (`TASK_STREAK_TIERS`, `streakBonusPct`, `streakBonusPoints`, `nextStreakTier`, `vnCalendarDay`, `evaluateTaskStreak`).
- `src/lib/task-streak.test.ts`: 53 unit tests bao phủ toàn bộ bảng quy đổi, ranh giới múi giờ VN, 6 nhánh xử lý, `revision + trễ hạn`, và `overdueExtended`.
- `src/integrations/supabase/types.ts`: cập nhật types cho cột mới và RPC `my_task_streak`, `points_leaderboard`.
- `src/lib/tasks.functions.ts`: `getTaskPeople` select thêm `task_streak, is_leader`.
- `AGENTS.md`: ghi nhận quyết định kiến trúc Task Streak.

## Verification

- **Typecheck** (`tsc --noEmit`): PASS (0 errors).
- **ESLint** (`src/lib/task-streak.ts`, `src/lib/task-streak.test.ts`, `src/lib/tasks.functions.ts`): PASS (0 errors, 0 warnings).
- **Unit Tests** (`vitest run`): PASS — 73/73 test files, 682/682 tests (trong đó `src/lib/task-streak.test.ts`: 53/53 tests).
- **Production Build** (`vite build`): PASS (client + server + Nitro).

> **Lưu ý vận hành:** `supabase/migrations/0093_task_streak_bonus.sql` đã được chạy tay trong Supabase SQL Editor trên cả project dev và prod (2026-12-15); cột, trigger và hàm đã được kiểm tra trực tiếp trên DB (`pct(3)=10`, `pct(10)=50`, `pts(5,50)=3`, `pts(5,10)=1`, `streak_nonzero=0`).
