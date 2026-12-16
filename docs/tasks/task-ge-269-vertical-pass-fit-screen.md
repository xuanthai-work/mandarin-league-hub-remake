# TASK-GE-269: Thẻ đứng vừa trọn màn hình

Ngày: 2026-12-16. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Ở Cổng thành viên, thẻ đứng luôn cao 913px trên desktop nên phải cuộn mới xem hết, họ tên, Ban và Chức vụ dài bị cắt "...". User yêu cầu thu nhỏ để thấy toàn cảnh, sau đó yêu cầu giảm thêm.

## Thay đổi

- `src/lib/pass-scale.ts` (mới): thẻ đứng có một bản thiết kế rộng 384px, `verticalPassScale` tính hệ số `zoom` theo chỗ trống (sàn 0.7, trần 1.1).
- `src/lib/pass-scale.test.ts` (mới): test cho các cỡ màn, sàn, trần, giới hạn bề ngang.
- `src/routes/_authenticated/member.dashboard.tsx`: đo chỗ trống và áp `zoom`; bỏ các biến thể `md:` ở thẻ đứng; họ tên, Ban, Chức vụ xuống dòng thay vì cắt; họ tên dùng `leading-[1.45]` để không mất dấu chữ hoa; thu khoảng trống quanh thẻ; thanh nút dùng `px-2 sm:px-3`; ảnh tải thẻ đứng giữ rộng 1152px. Thẻ ngang không đổi.

## QA

- Lần 1: FAIL, `line-clamp` cắt mất dấu ngã của "NGUYỄN".
- Lần 2: FAIL, ở 360×640 thanh nút xuống 2 dòng và lấn ra ngoài màn hình.
- Lần 3: PASS.

## Verification gates (Dev chạy trên mã cuối)

- `pnpm exec tsc --noEmit`: 0 lỗi.
- `pnpm run lint`: 0 lỗi, 30 warning cũ.
- `pnpm run test`: 81 file, 737 test pass.
- Playwright (tên, Ban, Chức vụ dài giả lập ở phản hồi, không ghi DB): 1366×650, 1920×950, 390×740, 360×640 đều vừa màn hình, không cắt chữ; mặt sau đúng kích thước; PNG tải về 1152×1827.
- Chưa kiểm trên điện thoại thật (Safari / Chrome Android).
