# TASK-GE-270: Giao diện đăng nhập theo theme TML mới

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Bên design gửi gói theme mới (`TML-UI-2K`: bảng màu `--tml-*`, ảnh nền `login.jpg` / `home.jpg`, mockup AI chỉ để tham khảo vị trí). Yêu cầu thử theme cho riêng trang `/login`, giữ nguyên logic đăng nhập và quên mật khẩu. Ô "Ghi nhớ đăng nhập" trong mockup để làm ở task sau.

## Thay đổi

- `src/styles.css`: khối `.tml-login` (token `--tml-*` chỉ trong phạm vi này, nền, bố cục), `.tml-login-stage`, `.tml-login-art` (ảnh trên đầu ở điện thoại, phủ nền từ 768px).
- `src/routes/login.tsx`: thanh trên cùng (logo, "Liên Đoàn Hán Ngữ", "Cổng thông tin nội bộ", "Về website TML" qua `HomeLink`), tagline trái từ lg, card bên phải có nhãn, icon, nút hiện/ẩn mật khẩu, nút có mũi tên, dòng "Liên hệ quản trị viên" (mailto), chân trang. Logic không đổi.
- `src/routes/__root.tsx`: ẩn nút nổi "← Trở về Website TML" riêng ở `/login` (các trang khác giữ nguyên).
- `public/login-bg.jpg` (mới): sao chép nguyên byte `login.jpg` (805122 byte).
- `AGENTS.md`: thêm một dòng quyết định về token theme có phạm vi.

## QA

- Lần 1: FAIL, tagline đè lên cột xanh và cành cây, nút nổi che logo.
- Lần 2: PASS. Chụp 1440×900, 1920×1080, 390×844, 360×640: không tràn ngang, tagline nằm trên vùng trời, nút nổi đã ẩn. Thử đăng nhập sai (lỗi màu `#B42318`), chuyển chế độ quên mật khẩu (xóa lỗi cũ) và nút hiện/ẩn mật khẩu.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 81 file, 737 test pass.
- Chưa kiểm: đăng nhập thành công bằng tài khoản thật, gửi email đặt lại thật.
