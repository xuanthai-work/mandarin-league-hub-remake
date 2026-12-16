# TASK-GE-267: Gỡ luồng Thư viện và QR trên thẻ thành viên

## Bối cảnh & yêu cầu

Dự án hệ thống tài liệu bị hủy, User yêu cầu không còn liên kết với nó và chọn bỏ hẳn QR trên thẻ. Luồng cũ: QR → `/library-access` → phiên Thư viện → `/member/library` (trang giữ chỗ, không gọi hệ thống ngoài).

## Thay đổi

- Xóa `library-access.tsx`, `member.library.tsx`, `member-library.ts`, `member-library.functions.ts`, `member-library.test.ts`.
- `member.dashboard.tsx`: bỏ QR, `AUTH TOKEN` và query `my_pass`; mặt sau căn giữa mã thành viên, mã vạch, nút sao chép.
- `admin.members.tsx`: bỏ nút "Làm mới mã QR" và cột "Thao tác", chia lại độ rộng cột.
- `login.tsx`, `domain.ts`, `__root.tsx`, `view-transition.ts`, `PageBreadcrumb.tsx`, `dict.ts`, `types.ts`, `routeTree.gen.ts`: bỏ mọi tham chiếu.
- `PRODUCT.md`: bỏ "Thư viện".
- `supabase/migrations/0097_drop_member_pass_library.sql`: drop hai bảng và bốn hàm của Member Pass / Thư viện. Chạy sau khi code mới đã deploy.

## Kết quả nghiệm thu

- Gate (Dev): tsc 0 lỗi, lint 0 lỗi (30 warning cũ), test 733/733 pass.
- Grep `src/` không còn tên cũ; `/library-access`, `/member/library` trả 404.
- Playwright: thẻ ngang/đứng, hai mặt, ở 1280px và 390px; tải ảnh thẻ được; trang Thành viên và drawer không còn nút QR, không lỗi console.
- Điều hướng sau đăng nhập chỉ kiểm qua code.

## Ngoài phạm vi (ghi nhận)

Drawer thành viên có thanh cuộn ngang do nhãn quyền `whitespace-nowrap` ở mục "Quyền quản trị".
