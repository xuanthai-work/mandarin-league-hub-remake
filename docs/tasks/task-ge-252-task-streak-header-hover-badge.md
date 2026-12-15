# TASK-GE-252-TASK-STREAK-HEADER-HOVER-BADGE

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Gỡ bỏ thanh banner Task Streak dài chiếm nguyên một hàng ngang trên `/admin/tasks`, thay bằng duy nhất một icon ngọn lửa trần (không khung viền, kích thước 32px/36px) đặt ngay bên phải thanh breadcrumb `[ 🏠 > Nhiệm vụ ]` ở top header; khi hover (hoặc chạm/focus) mới bật `HoverCard` hiển thị đầy đủ thông tin chuỗi.

## Thay đổi

- `src/components/ui/hover-card.tsx`: bọc `HoverCardContent` trong `HoverCardPrimitive.Portal` với `z-[60]` để nổi trên `.admin-shell` (`z-50`) và không bị cắt bởi container cuộn.
- `src/components/admin/admin-header-context.ts`, `AdminHeaderProvider.tsx`, `AdminPageHeader.tsx`, `src/routes/_authenticated/admin.tsx`: thêm slot `titleExtra` hiển thị ngay bên phải `<HeaderBreadcrumb />`.
- `src/components/admin/tasks/TaskStreakBadge.tsx` & `TaskStreakBadge.test.tsx`: tạo trigger trong suốt không viền chỉ gồm icon `StreakFlame` cỡ lớn (`32px`/`36px`), mở `HoverCard` khi hover/focus/chạm (kèm sửa chính tả `"trần tối đa +50%"`), ẩn với `loading` hoặc `isLeader`.
- `src/routes/_authenticated/admin.tasks.tsx`: gỡ `<TaskStreakBanner />` khỏi body, truyền `<TaskStreakBadge />` vào `titleExtra` của `<AdminPageHeader />`.
- Xóa file thừa `src/components/admin/tasks/TaskStreakBanner.tsx`.

## Verification

- **Typecheck** (`tsc --noEmit`): PASS (0 errors).
- **ESLint** (10 file thay đổi/tạo mới): PASS (0 errors, 2 warning `react-refresh` có sẵn).
- **Unit Tests** (`vitest run`): PASS — 75/75 test files, 715/715 tests (bao gồm `StreakFlame.test.tsx` 21 tests và `TaskStreakBadge.test.tsx` 4 tests).
- **Production Build** (`vite build`): PASS (client + server + Nitro).
