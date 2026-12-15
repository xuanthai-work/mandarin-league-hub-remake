# TASK-GE-253-TASK-STREAK-PRIVACY-AND-CONTRIBUTIONS

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Chốt chặt quy tắc nghiệp vụ Task Streak và hoàn thiện toàn bộ giao diện còn lại:
1. Các nhiệm vụ hoàn thành trước khi có tính năng Task Streak (`streak_at_completion IS NULL`) không được tính chuỗi và không hiển thị sai là nộp trễ hạn.
2. **Riêng tư chuỗi cá nhân:** Mỗi thành viên chỉ nhìn thấy chuỗi của chính mình (`my_task_streak()` / `my_account()`), không lộ chuỗi người khác qua RPC, API hay UI.
3. Hoàn thiện hiển thị dòng `Thưởng chuỗi` trên `/admin/contributions` và chuỗi cá nhân trên `/member/dashboard`, đồng thời sửa các lỗi còn sót (`dueBadge` khi xóa hạn sau quá hạn, thứ tự ghép `people` làm mất `is_leader`, invalidation cache sổ điểm).

## Thay đổi

- `supabase/migrations/0094_task_streak_private_leaderboard.sql`: cập nhật `points_leaderboard()` chỉ trả lại 7 cột gốc (gỡ `task_streak`, `best_task_streak`) để không lộ chuỗi người khác ở tầng DB.
- `src/integrations/supabase/types.ts`: đồng bộ type trả về của `points_leaderboard()`.
- `src/lib/tasks.functions.ts`: gỡ `task_streak` khỏi `getTaskPeople()`; bổ sung `is_leader` cho `getAssignableMembers()`.
- `src/routes/_authenticated/admin.tasks.tsx`, `TaskKanbanBoard.tsx`, `TaskKanbanCard.tsx`, `TaskDetailModal.tsx`:
  - Chip thưởng chuỗi trên thẻ Kanban `done` và khối *Thưởng chuỗi của bạn* trong `TaskDetailModal` chỉ hiển thị khi `isMine === true` (dùng `myStreak` cá nhân).
  - Task cũ có `streak_at_completion == null` hiển thị trung tính *"Hoàn thành trước khi áp dụng tính năng Task Streak."*
  - Nút duyệt & hộp thoại xác nhận duyệt chỉ hiển thị điểm gốc (kèm ghi chú tự động cộng thưởng chuỗi nếu đạt chuẩn), không lộ chuỗi của người được giao.
  - Sửa thứ tự ghép `people` (`[...memberList, ...taskPeople]`) và invalidate thêm `my-account`, `points-history`, `points-stats` sau khi duyệt.
- `src/components/admin/tasks/shared.ts` & `shared.test.ts`: sửa `dueBadge()` vẫn báo đỏ khi `overdue_extended === true` dù `due_on` bị xóa về `null`; bỏ `task_streak` khỏi `TaskMember`; thêm unit test.
- `src/lib/points.ts` & `src/lib/points.test.ts`: thêm `POINT_KIND["streak"] = "Thưởng chuỗi"`.
- `src/components/admin/contributions/TransactionLedger.tsx`: thêm tone `warning` cho `kind = "streak"`.
- `src/components/admin/contributions/ContributionsMetrics.tsx`: thẻ *Nhiệm vụ nghiệm thu* hiển thị thêm `+Xđ thưởng chuỗi` khi phát sinh thưởng chuỗi trong tháng.
- `src/routes/_authenticated/member.dashboard.tsx`: hiển thị chuỗi cá nhân & kỷ lục (ẩn với Thẻ Lãnh đạo) trong popup *Cấp bậc, Điểm & Quyền lợi* của chính thành viên.
- `AGENTS.md`: cập nhật tài liệu kiến trúc ghi rõ quy tắc riêng tư chuỗi và task cũ `streak_at_completion IS NULL`.

## Verification

- **Typecheck** (`tsc --noEmit`): PASS (0 errors).
- **ESLint** (12 file thay đổi): PASS (0 errors, 0 warnings).
- **Unit Tests** (`vitest run`): PASS — 75/75 test files, 717/717 tests.
- **Production Build** (`vite build`): PASS (client + server + Nitro).

> **Lưu ý vận hành:** Chạy thêm migration `supabase/migrations/0094_task_streak_private_leaderboard.sql` trên Supabase SQL Editor để gỡ 2 cột `task_streak`, `best_task_streak` khỏi RPC `points_leaderboard()`.
