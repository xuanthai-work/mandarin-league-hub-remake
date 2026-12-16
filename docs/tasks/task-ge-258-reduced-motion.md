# TASK-GE-258-REDUCED-MOTION

Ngày: 2026-12-16. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Bật "giảm chuyển động" trên hệ điều hành mà modal, drawer, dropdown, dialog vẫn trượt và phóng. Bước 1 trong đợt nâng cấp hiệu ứng.

## Thay đổi

- `src/routes/_authenticated/admin.tsx`: bọc layout admin bằng `<MotionConfig reducedMotion="user">` cho `motion/react`.
- `src/styles.css`: dưới `prefers-reduced-motion: reduce`, đưa các biến translate / scale / rotate của `tw-animate-css` về trung tính, giữ hiệu ứng mờ.
- `AGENTS.md`: thêm một dòng quyết định kiến trúc.

## Verification

- Dev chạy: `tsc` 0 lỗi; `lint` 0 lỗi, 30 warnings cũ; `test` 729/729.
- QA trên dev server bằng Playwright, giả lập `reduce` và `no-preference`:
  - Menu mobile admin: keyframe `translate3d(0,0,0)` khi reduce, `-100%` khi không.
  - Drawer, modal giao nhiệm vụ: khi reduce về vị trí cuối ngay sau khung đầu; drawer khi không reduce vẫn trượt.
  - Select, dialog cơ cấu tổ chức: khi reduce chỉ mờ dần, đúng vị trí; khi không vẫn phóng nhẹ.
  - Đóng bằng Esc không còn lớp phủ kẹt. Console 0 lỗi.

## Ghi chú

Khung drawer không có hiệu ứng mờ riêng nên khi reduce sẽ hiện và đóng ngay, chỉ nền mờ dần.
