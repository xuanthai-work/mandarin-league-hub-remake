# TASK-GE-265 — Nền đánh dấu trượt ở sidebar

## Bối cảnh & yêu cầu

Bước 7 (phần 1) của đợt nâng cấp hiệu ứng: nền đánh dấu mục đang mở trượt sang mục mới trong 200ms.

## Thay đổi

- `src/components/admin/kit/NavIndicator.tsx` (mới): một khối nền đo vị trí `[aria-current="page"]`, cập nhật bằng `MutationObserver` và `ResizeObserver`.
- `src/routes/_authenticated/admin.tsx`: bỏ nền trong `NAV_ACTIVE`, gắn `NavIndicator` vào `<nav>`.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (30 cảnh báo cũ); test 737/737.
- QA (Playwright, dev server): nền trùng khít mục đang chọn khi tải trang, sau khi đổi mục, thu/mở nhóm, ở `/admin/news/new` và trong menu mobile; có trượt khi đổi mục; giảm chuyển động thì tắt transition. Chế độ tối chỉ kiểm qua code.
