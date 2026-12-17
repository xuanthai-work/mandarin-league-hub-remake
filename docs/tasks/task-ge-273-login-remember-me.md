# TASK-GE-273: Ghi nhớ đăng nhập

Ngày: 2026-12-17. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Mockup design có ô "Ghi nhớ đăng nhập". Trước đó phiên Supabase luôn nằm trong `localStorage`. Yêu cầu: tick (mặc định) giữ phiên qua lần đóng trình duyệt; bỏ tick thì phiên chỉ sống trong tab (`sessionStorage`). Phiên cũ không bị đăng xuất.

## Thay đổi

- `src/integrations/supabase/previewAuthStorage.ts`: `createAuthStorage(local, session)` đọc cờ `tml-auth-remember` ở mỗi lần ghi (token làm mới đi đúng kho), `getItem` đọc `session` rồi `local`, `removeItem` xóa cả hai, `sessionStorage` lỗi thì rơi về `localStorage`; `setRememberLogin` / `getRememberLogin`; `browserAuthStorage()` dùng storage mới.
- `src/integrations/supabase/previewAuthStorage.test.ts` (mới): 6 test (mặc định, bỏ tick, đổi chế độ, phiên cũ, xóa cả hai, sessionStorage lỗi).
- `src/routes/login.tsx`: ô tick (mặc định bật) cạnh "Quên mật khẩu?", ẩn ở chế độ quên mật khẩu; `setRememberLogin(remember)` ngay trước `signInWithPassword`.
- `AGENTS.md`: thêm dòng quyết định về kho lưu phiên.

## QA

- Giao diện: ô tick có mặc định bật; 390×844 và desktop cùng một hàng với "Quên mật khẩu?"; 360×640 xuống hai dòng (cho phép trong spec), không tràn ngang; chế độ quên mật khẩu không có ô tick.
- Module thật trên dev server: tick ghi `localStorage` (session trống), bỏ tick ghi `sessionStorage` (local trống), đổi chế độ chuyển khóa sang đúng kho, `removeItem` xóa khóa, cờ xóa khi tick lại.
- Phiên cũ trong `localStorage` vẫn đọc được khi cờ là "0"; đăng xuất xóa khóa phiên.
- Chưa kiểm: đăng nhập thành công thật ở cả hai chế độ rồi đóng/mở trình duyệt (cần tài khoản test).

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 82 file, 743 test pass.
