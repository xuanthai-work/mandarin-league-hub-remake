# TASK-GE-262-OVERLAY-MOTION

Ngày: 2026-12-16. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Modal và drawer admin đóng chậm như mở, menu mobile admin đóng là biến mất, lịch sử nội dung dùng drawer tự dựng. Yêu cầu: modal 240/180ms, drawer và menu mobile 260/200ms, lịch sử nội dung dùng `AdminDrawer`.

## Thay đổi

- `admin/kit/overlay-motion.ts` (mới): thời lượng và easing dùng chung.
- `AdminModal.tsx`, `AdminDrawer.tsx`: bỏ spring, dùng hằng số chung.
- `admin.tsx`: menu mobile có hiệu ứng đóng.
- `ContentHistory.tsx`: dùng `AdminDrawer` (rộng 640px).
- Test mới: `ContentHistory.test.tsx`.

## Verification

- Dev chạy: `tsc` 0 lỗi; `lint` 0 lỗi, 30 warnings cũ; `test` 737/737.
- QA: đọc diff; trên dev server: menu mobile trượt ra khi đóng; drawer lịch sử ở 1280px và 390px nhận focus, không cắt chữ, Esc đóng; không lỗi console.
