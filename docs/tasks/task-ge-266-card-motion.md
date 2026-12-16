# TASK-GE-266 — Card hiện lần lượt và phản hồi khi nhấn

## Bối cảnh & yêu cầu

Bước 7 (phần 2, cuối đợt nâng cấp hiệu ứng): lưới card admin hiện lần lượt, card bấm được lún về khi nhấn.

## Thay đổi

- `src/styles.css`: class `.stagger-children` và keyframe `tml-card-in`, chỉ chạy khi không giảm chuyển động.
- `admin.departments.tsx`, `admin.teachers.tsx`, `admin.benefits.tsx`, `admin.partners.tsx`: gắn class vào lưới card.
- `TeacherCard`, `BenefitCard`, `PartnerCard`: thêm `active:translate-y-0 active:shadow-xs`.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (30 cảnh báo cũ); test 737/737.
- QA (Playwright, dev server): bốn lưới có trễ 0–280ms; hover nổi 2px, nhấn về 0; giảm chuyển động thì không có animation; lọc tìm kiếm không chạy lại ở card còn hiển thị (card mới hiện lại thì fade).
