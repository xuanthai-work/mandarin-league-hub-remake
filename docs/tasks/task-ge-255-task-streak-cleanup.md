# TASK-GE-255-TASK-STREAK-CLEANUP

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Sau khi review code Task Streak (GE-250…254): sửa lỗi trigger gắn cờ quá hạn cho task đã nộp đúng hạn, mở panel "Xem trước các mốc lửa" cho mọi thành viên (trước đó chỉ Admin) và dọn phần code lặp / chết. Không đổi hành vi nghiệp vụ khác.

## Thay đổi

- `supabase/migrations/0095_task_streak_overdue_trigger_fix.sql` (mới): `_tasks_track_overdue_extension()` chỉ gắn `overdue_extended` khi task chưa `submitted`/`done`.
- `src/lib/task-streak.ts`: thêm `TASK_STREAK_CEILING_PCT`, `streakLadderText()` dựng từ `TASK_STREAK_TIERS`.
- `src/components/StreakFlame.tsx` (+ test): `streakVisualTier()` lấy bậc từ `TASK_STREAK_TIERS`; xóa `StreakPill` (code chết).
- `src/components/admin/tasks/TaskStreakBadge.tsx` (+ test): bỏ `canPreview`, panel xem trước luôn hiện cho mọi thành viên không phải Lãnh đạo; thang bậc lấy từ helper.
- `src/components/admin/tasks/shared.ts` (+ test): thêm `approveConfirmCopy`, `doneStreakCopy`, `liveStreakCopy` (thay các IIFE); câu `bonusPct === 0` đổi thành "cần chuỗi x3 để bắt đầu thưởng".
- `src/components/admin/tasks/TaskDetailModal.tsx`, `src/routes/_authenticated/admin.tasks.tsx`: dùng các hàm trên, bỏ IIFE và `isAdmin`.
- `src/components/portal/MemberStreakRow.tsx` (+ test, mới) và `src/routes/_authenticated/member.dashboard.tsx`: tách khối chuỗi thành component.
- `AGENTS.md`: ghi rõ trigger không gắn cờ cho task đã `submitted`/`done`.

## Verification

- `pnpm exec tsc --noEmit`: 0 errors (Dev).
- `pnpm run lint`: 0 errors, 30 warning cũ (Dev).
- `pnpm run test`: 78 files, 729 tests pass (Dev).
- QA kiểm trên dev server (tài khoản Co-founder): `/admin/tasks` không lỗi console, hover icon lửa hiện panel "Xem trước các mốc lửa" và thang bậc từ `TASK_STREAK_TIERS`.

> **Vận hành:** chạy tay `0095_task_streak_overdue_trigger_fix.sql` trên Supabase dev rồi prod. Chưa chạy.
