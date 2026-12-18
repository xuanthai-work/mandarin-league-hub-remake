# TASK-GE-280-NAV-BADGE-RIGHTS-CLEANUP

## Bối cảnh & yêu cầu

Tiếp theo `TASK-GE-279`. Chấm đỏ "việc chờ xử lý" trên sidebar admin phải chỉ hiện cho người xử lý được việc đó: người chỉ có `courses.view` thấy chấm đỏ Khóa học mà không bao giờ tắt được. Kèm theo xóa một quy tắc CSS không có tác dụng lên ảnh thẻ xuất ra.

## Thay đổi

- `src/components/admin/useAdminNavBadges.ts`: đếm đơn khóa học chỉ khi có `courses.edit`, ứng viên chỉ khi có `candidates.edit`; người không phải admin không tính task `submitted` giao cho chính mình.
- `src/styles.css`: xóa `.tml-pass.is-exporting .badge-sheen/.badge-aura` (`html-to-image` không mang CSS ngoài vào phần con của `<svg>`; đoạn ẩn inline trong `downloadCard` mới có tác dụng).
- `src/components/admin/useAdminNavBadges.test.ts` (mới): 4 test điều kiện quyền.

## Kết quả kiểm tra

- `pnpm exec tsc --noEmit`: 0 lỗi (Dev).
- `pnpm run lint`: 0 lỗi, 30 warnings cũ (Dev).
- `pnpm run test`: 84 file, 755 test pass (Dev).
- Playwright, tài khoản test quyền admin, DB dev (chỉ đọc):
  - Chấm đỏ hiện ở Nhiệm vụ và Feedback (mỗi mục 1 việc), không hiện ở Khóa học và Ứng viên (0 đơn chờ); nhóm thu gọn hiện chấm ở tiêu đề nhóm.
  - Ảnh thẻ ngang tải về không có vệt sáng của huy hiệu, nhãn cấp bậc một dòng.
  - Bảng cấp bậc tính theo mốc mới (`10/100 điểm`).
- Trường hợp chỉ có `*.view` mới kiểm bằng test, chưa thử bằng tài khoản thật.
