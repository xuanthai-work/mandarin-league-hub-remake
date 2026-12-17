# TASK-GE-271: Bỏ chữ giữa thanh trên trang đăng nhập

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Sau TASK-GE-270, thanh trên của `/login` có chữ "Cổng thông tin nội bộ" ở giữa. User yêu cầu bỏ chữ này.

## Thay đổi

- `src/routes/login.tsx`: xóa phần tử chữ ở giữa `<header>`; logo vẫn sát trái, "Về website TML" sát phải. Tiêu đề "Cổng nội bộ" trong card không đổi.

## QA

- Playwright 1440 và 390: header còn 2 phần tử, không còn chữ "Cổng thông tin", không tràn ngang, h1 "Cổng nội bộ" giữ nguyên.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 81 file, 737 test pass.
