# TASK-GE-263 — Hiệu ứng menu thả xuống

## Bối cảnh & yêu cầu

Bước 5 của đợt nâng cấp hiệu ứng. DropdownMenu, Select và Popover chạy 150ms, phóng từ 95%. `popover.tsx` dùng cú pháp Tailwind v3 cho `transform-origin` nên popover phóng từ giữa.

## Thay đổi

- `src/components/ui/popover.tsx`: 140ms, scale 98%, sửa `origin-(--radix-popover-content-transform-origin)`.
- `src/components/ui/dropdown-menu.tsx`: `DropdownMenuContent` và `DropdownMenuSubContent` 140ms, scale 98%.
- `src/components/ui/select.tsx`: `SelectContent` 140ms, scale 98%.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (30 cảnh báo cũ); test 737/737.
- QA (Playwright, dev server): Select, DropdownMenu, Popover mở 0.14s từ 0.98; DropdownMenu và Popover đóng 0.14s; popover ở ô chọn ngày có `transform-origin` tại góc sát nút bấm. Submenu chỉ kiểm qua code.
