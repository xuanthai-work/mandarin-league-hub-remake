# TASK-GE-272: Ảnh đăng nhập trên điện thoại thấp hơn

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Trên điện thoại, ảnh nguyệt môn ở đầu `/login` cao 38% màn hình (320px ở 390×844), đẩy form xuống thấp. User yêu cầu thu hẹp chiều dọc.

## Thay đổi

- `src/styles.css`: `.tml-login-art` mặc định đổi `height` 38svh → 26svh, `min-height` 220px → 160px. Rule từ 768px trở lên không đổi.

## QA

- Playwright: 390×844 ảnh cao 219px (thấy trọn nguyệt môn, card và chân trang vừa trong màn hình); 360×640 cao 166px; 1440×900 desktop không đổi; không tràn ngang.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 81 file, 737 test pass.
