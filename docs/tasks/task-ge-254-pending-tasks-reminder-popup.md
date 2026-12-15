# TASK-GE-254-PENDING-TASKS-REMINDER-POPUP

- **Ngày**: 2026-12-15
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Khi thành viên đăng nhập vào cổng (`/admin/*`, `/member/dashboard`) hoặc chuyển sang mục Nhiệm vụ (`/admin/tasks`), nếu họ còn nhiệm vụ **mới giao (`assigned`)** hoặc **cần làm lại (`revision`)** chưa xem trong phiên hiện tại, tự động bật popup thông báo danh sách nhiệm vụ và chuyển ngay tới `/admin/tasks` khi bấm vào thông báo.

## Thay đổi

- `src/lib/pending-tasks-reminder.ts` & `src/lib/pending-tasks-reminder.test.ts`:
  - Quản lý trạng thái đã xem theo phiên đăng nhập (`sessionStorage`) theo key `id:status` cho từng thành viên (tự hiện lại nếu có nhiệm vụ mới được giao thêm hoặc nhiệm vụ cũ bị yêu cầu làm lại, xóa sạch khi đăng xuất).
  - Tóm tắt tiêu đề/mô tả theo 3 tình huống (chỉ mới giao, chỉ cần làm lại, hoặc cả hai).
- `src/components/portal/PendingTasksDialog.tsx` & `src/components/portal/PendingTasksDialog.test.tsx`:
  - Popup `PendingTasksDialog` liệt kê tối đa 5 nhiệm vụ nổi bật kèm nhãn `Mới giao` / `Cần làm lại`, hạn chót, điểm thưởng, Ban, người giao và góp ý làm lại; bấm bất kỳ dòng nhiệm vụ hoặc nút chính đều đóng popup và điều hướng tới `/admin/tasks`.
  - Wrapper `PendingTasksReminder` đọc nhiệm vụ của chính thành viên (theo RLS `tasks`, không cần migration mới) và refetch khi chuyển vào `/admin/tasks` hoặc focus lại cửa sổ.
- `src/routes/_authenticated/admin.tsx`: bổ sung `memberId` vào `useAdminAccess()`, gắn `PendingTasksReminder` vào `AdminLayout`, xóa trạng thái đã xem khi đăng xuất.
- `src/routes/_authenticated/member.dashboard.tsx`: gắn `PendingTasksReminder` trên Cổng thành viên, xóa trạng thái đã xem khi đăng xuất.
- `src/routes/_authenticated/admin.tasks.tsx`: invalidate `my-pending-tasks` sau các thao tác cập nhật nhiệm vụ.

Không cần chạy migration database mới.

## Verification

- **Typecheck** (`tsc --noEmit`): PASS (0 errors).
- **ESLint** (7 file tạo mới/chỉnh sửa): PASS (0 errors).
- **Unit Tests** (`vitest run`): PASS — 77/77 test files, 724/724 tests (bao gồm 7 tests mới cho reminder & dialog).
- **Production Build** (`vite build`): PASS (client + server + Nitro).
