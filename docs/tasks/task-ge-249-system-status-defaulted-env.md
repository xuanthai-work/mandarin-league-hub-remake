# TASK-GE-249-SYSTEM-STATUS-DEFAULTED-ENV

- **Dev**: Gemini
- **Ngày**: 2026-12-14
- **Kết quả QA**: PASS

## Bối cảnh & yêu cầu

Trang Cài đặt báo "Gửi email (Resend): Thiếu một phần" khi thiếu `RESEND_FROM`, dù biến này có giá trị mặc định và email vẫn gửi bình thường.

## Thay đổi

- `src/lib/system-status.ts`: thêm `defaulted` (biến có mặc định, không ảnh hưởng `level`) và `usingDefault`; `RESEND_FROM` chuyển sang `defaulted`. `CRON_SECRET` vẫn là `optional`.
- `src/components/admin/settings/SystemSection.tsx`: hiện dòng "Đang dùng mặc định", gộp markup vào `EnvKeyList`.
- `src/lib/system-status.test.ts`: cập nhật test theo hành vi mới.

Không có migration.

## Verification

- `pnpm exec tsc --noEmit`: 0 errors (Dev).
- `pnpm run lint`: 0 errors, 29 warnings cũ (Dev).
- `pnpm run test`: 72 file, 629 test pass (Dev).
- QA: Playwright trên `/admin/settings`, mục email "Đã cấu hình", 7/7 tích hợp. Local có đặt `RESEND_FROM` nên dòng "Đang dùng mặc định" không hiện; trường hợp thiếu biến kiểm qua unit test và code.
