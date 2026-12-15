# TASK-GE-251-TASK-STREAK-TASKS-UI

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Đưa **Task Streak** (đã có DB & engine từ `TASK-GE-250`) lên giao diện trang Nhiệm vụ `/admin/tasks`: ngọn lửa đổi màu theo cấp chuỗi kiểu TikTok dùng chung toàn app, thanh trạng thái chuỗi cá nhân, nhắc tác động chuỗi khi nộp báo cáo, preview điểm gốc + thưởng chuỗi khi duyệt, và đồng bộ cách tính đúng hạn theo ngày nộp giờ Việt Nam. Đây là Atomic Task 2 / 3 (Atomic 3 / 3 là `TASK-GE-252` cho `/admin/contributions` và `/member/dashboard`).

## Thay đổi

- `src/components/StreakFlame.tsx` (mới):
  - `streakVisualTier(streak)` trả `{ key, label, pct, shell, core, pillClass, surfaceClass, textClass, glowClass }` cho đủ 6 bậc khớp 1-1 với `TASK_STREAK_TIERS` (0 → xám tro, 1–2 vàng hổ phách, 3–4 cam rực, 5–6 đỏ cam, 7–9 tím hồng, ≥ 10 xanh lam điện).
  - `StreakFlame`: SVG 2 lớp (vỏ gradient + lõi sáng), `useId()` cho mọi `<linearGradient>`, tông màu light/dark, `motion-safe:animate-pulse` chỉ ở bậc ≥ 10, bậc 0 là viền mảnh chưa tô sáng; có `decorative` để không đọc trùng với chữ bên cạnh.
  - `StreakPill`: pill gồm lửa + số chuỗi/nhãn tùy chọn (dùng lại cho `TASK-GE-252`).
- `src/components/StreakFlame.test.tsx` (mới): 20 tests — toàn bộ 6 bậc + `pct` khớp `streakBonusPct`, giá trị âm/NaN/Infinity về bậc tro, 6 pill tone khác nhau, gradient không trùng id khi render nhiều thẻ, mô tả cho screen reader.
- `src/components/admin/tasks/TaskStreakBanner.tsx` (mới): strip `rounded-2xl` đọc `my_task_streak()` do trang truyền vào, hiện chuỗi hiện tại + pill `+X%`, tiến độ tới mốc kế tiếp qua `nextStreakTier()`, kỷ lục `best_task_streak`, thang 4 mốc; tự ẩn khi đang tải, không có hồ sơ thành viên hoặc `is_leader`.
- `src/components/admin/tasks/shared.ts`:
  - `Task` thêm `revision_count`, `overdue_extended`, `streak_at_completion`, `streak_bonus_pct`, `streak_bonus_points`; `TaskMember` thêm `task_streak`, `is_leader` (đều optional, fallback an toàn).
  - `dueBadge()` dùng `vnCalendarDay()` thay `localDay()`; nhãn `Xong/Nộp DD/MM/YYYY` theo `completed_at ?? submitted_at`, màu đúng/trễ tính theo ngày nộp `submitted_at ?? completed_at` và `overdue_extended`.
  - `previewApprovals()`: mirror `review_task()` cho nhiều báo cáo liên tiếp của cùng một người (chuỗi tăng dần từng lần duyệt, leader nhận 0 điểm).
- `src/components/admin/tasks/shared.test.ts`: giữ nguyên 6 test `dueBadge` cũ, thêm 4 test `dueBadge` (duyệt muộn vẫn xanh, fallback `completed_at`, `overdue_extended` luôn đỏ, múi giờ VN cho báo cáo 23:30) và 4 test `previewApprovals`.
- `src/components/admin/tasks/TaskKanbanCard.tsx`: chip thưởng chuỗi cạnh chip điểm ở footer thẻ `done` khi `streak_bonus_points > 0`, lửa `size={12}`, màu theo bậc, `title="Thưởng chuỗi x{n} (+{pct}%)"`, không thêm dòng mới.
- `src/components/admin/tasks/TaskSubmitDialog.tsx`: nhận `task` + `myStreak`, banner tác động chuỗi cho đủ 5 trạng thái (`increment`, `keep_revised`, `reset`, `no_deadline`, `zero_points`) ngay trên nhóm nút Zalo/Link, ẩn với Lãnh đạo.
- `src/components/admin/tasks/TaskDetailModal.tsx`: khối "Thưởng chuỗi (Task Streak)" dưới mục điểm — snapshot cho task `done` (kèm tổng điểm thực nhận và lý do khi không có thưởng), live preview cho task đang mở; cảnh báo đỏ dưới ô Hạn chót khi gia hạn sau quá hạn; nút Duyệt hiện tổng điểm thực nhận kèm phần thưởng chuỗi; ẩn với Lãnh đạo.
- `src/routes/_authenticated/admin.tasks.tsx`: query `my_task_streak` (lỗi → `null`, banner ẩn), render banner đầu trang, `approveGroup` dùng `previewApprovals` để mô tả hộp thoại xác nhận theo từng trường hợp (thưởng chuỗi, quá hạn reset, làm lại giữ chuỗi, Lãnh đạo) và toast tổng điểm thực nhận; `refresh()` invalidate thêm `["my-task-streak"]` và `["points-leaderboard"]`.

## Verification

- **Typecheck** (`npx tsc --noEmit`): PASS (0 errors).
- **ESLint** (9 file tạo mới/chỉnh sửa): PASS (0 errors; 1 warning `react-refresh/only-export-components` ở `StreakFlame.tsx` — cùng loại warning đã có sẵn ở `TaskFormParts.tsx` vì file export cả helper lẫn component theo yêu cầu task).
- **Unit Tests** (`npm test`): PASS — 74/74 test files, 710/710 tests (riêng `StreakFlame.test.tsx`: 20 tests, `shared.test.ts`: 48 tests).
- **Production Build** (`npm run build`): PASS (client + server + Nitro).
- **Kiểm tra thật trên trình duyệt** (Chrome headless + session admin, `/admin/tasks`): PASS — banner, 4 cột Kanban, chip thưởng chuỗi, modal chi tiết với khối Task Streak; light + dark mode; console không còn lỗi.

## Sự cố & khắc phục (sau QA)

- **Triệu chứng:** mở `/admin/tasks` chỉ thấy màn hình "This page didn't load".
- **Nguyên nhân:** `admin.tsx` bọc toàn bộ khu admin trong `<LazyMotion features={domAnimation} strict>`; `TaskStreakBanner` dùng `motion.section`, mà strict mode của Motion ném lỗi khi gặp `motion.*` → error boundary của root route thay cả trang. Unit test bằng jsdom không bắt được vì không có `LazyMotion`.
- **Khắc phục:** đổi sang `m.section` (`import { m } from "motion/react"`), giống `AdminModal`/`AdminDrawer` trong kit; ghi quy ước này vào `AGENTS.md` để lần sau không lặp lại.

> **Lưu ý vận hành:** UI chỉ đọc các cột/RPC của migration `0093_task_streak_bonus.sql` (đã chạy trên dev và prod ngày 2026-12-15). Nếu một project chưa chạy `0093`, trang Nhiệm vụ vẫn chạy bình thường: `my_task_streak` lỗi → banner ẩn, các cột streak `undefined` → `?? 0` / `?? false` và không hiện chip thưởng.
