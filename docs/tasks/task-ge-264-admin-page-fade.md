# TASK-GE-264 — Fade khi chuyển trang admin

## Bối cảnh & yêu cầu

Bước 6 của đợt nâng cấp hiệu ứng: nội dung trang admin hiện dần 180ms. Gộp sửa class Tailwind v3 ở menu cấp HSK trang Giáo viên.

## Thay đổi

- `src/components/admin/kit/overlay-motion.ts`: thêm `PAGE_FADE`.
- `src/routes/_authenticated/admin.tsx`: bọc nội dung trang bằng `m.div` key theo `routeId`, chỉ đổi opacity.
- `src/routes/_authenticated/admin.teachers.tsx`: `w-(--radix-dropdown-menu-trigger-width)`.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (30 cảnh báo cũ); test 737/737.
- QA (Playwright, dev server): đổi mục thì opacity chạy 0 → 1; vào trình soạn tin có remount; sticky ở trình soạn tin vẫn dính; menu cấp HSK rộng 244px bằng nút bấm.
