# TASK-GE-289: Ứng viên tự rút đơn

## Bối cảnh & yêu cầu

Bỏ nút "Rút đơn" bên quản trị; ứng viên tự rút ở trang tra cứu, xác thực bằng email và số điện thoại đã đăng ký. Email cộng mã là không đủ vì tra bằng email đã hiện mã.

## Thay đổi

- `supabase/migrations/0100_withdraw_own_application.sql`: hàm `withdraw_application`, chỉ service role gọi được, khớp mã + email + 9 số cuối điện thoại; chỉ rút khi hồ sơ đang xử lý và chưa kết nạp.
- `src/lib/application-lookup.functions.ts`: server function `withdrawApplication` (reCAPTCHA, giới hạn IP dùng chung với tra cứu).
- `src/components/recruitment/ApplicationLookup.tsx` (+ test): khối rút đơn trong thẻ kết quả.
- `src/components/admin/candidates/CandidateDossierDrawer.tsx`: bỏ nút "Rút đơn", giữ "Khôi phục hồ sơ".
- `src/integrations/supabase/types.ts`, `AGENTS.md`.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (31 warning cũ); test 87 file, 776 pass.
- QA trên DB dev: sai email / số / số ngắn bị từ chối; số `+84` có dấu cách khớp; đã rút hoặc bị từ chối không rút được; anon không gọi được hàm; wishes và lịch sử đúng.
- QA quản trị (Playwright): không còn nút "Rút đơn", có "Khôi phục hồ sơ", không lỗi console.
- User tự bấm thử rút đơn ở `/join` thành công. Chưa kiểm màn 360px.
- Dữ liệu `[QA test]` đã xóa.

## Triển khai

Chạy `0100` trên DB prod trước khi đưa lên `main`.
