# TASK-GE-246 — Báo lỗi khi không gửi được email đặt lại mật khẩu

- Dev: Gemini
- QA: Claude — **PASS** (2026-12-07)

## Bối cảnh & yêu cầu

Chế độ "Quên mật khẩu" ở `/login` bỏ qua lỗi của `resetPasswordForEmail` và luôn báo thành công, kể cả khi SMTP hỏng (production trả 500 ngày 2026-12-07). Yêu cầu: lỗi máy chủ hoặc mạng thì báo chưa gửi được; lỗi 4xx (kể cả 429) giữ câu trung tính để không lộ tài khoản.

## Thay đổi

- `src/lib/password-reset.ts` (mới): `isResetSendFailure()` — đúng khi lỗi không có `status` hoặc `status >= 500`.
- `src/routes/login.tsx`: nhánh `forgot` hiện thông báo lỗi khi `isResetSendFailure`, không hiển thị `error.message`.
- `src/lib/password-reset.test.ts` (mới): test các mã trạng thái.

Không có migration.

## Verification gates

- Dev: `tsc` 0 lỗi; lint 0 lỗi (29 warning cũ); test 71 file / 603 test passed.
- QA: Playwright trên dev server, giả lập `/auth/v1/recover` (không gửi email thật). 200, 429, 400 → câu trung tính; 500, 503, mất mạng → thông báo lỗi; gửi lại 200 → hết lỗi. Nút trở lại bình thường ở mọi trường hợp. Đăng nhập mật khẩu kiểm qua diff (không đổi).
