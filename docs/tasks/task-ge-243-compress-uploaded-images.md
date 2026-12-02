# TASK-GE-243-COMPRESS-UPLOADED-IMAGES

- **Dev**: Gemini
- **Ngày**: 2026-12-02
- **Kết quả QA**: PASS (lần 1)

## Bối cảnh & yêu cầu

Ngày 28/11 project Supabase prod có 2,079 GB Storage egress trong một ngày (99,3% tổng egress) và chạm giới hạn gói free. Ảnh admin upload cho nội dung công khai được tải lên nguyên file gốc (tối đa 5 MB). Task nén và đổi kích thước ảnh ở trình duyệt trước khi upload. Link ký cache ở server là TASK-GE-244 riêng. Ảnh đã upload từ trước không đổi.

## Thay đổi theo file

- `src/lib/image-compress.ts` (mới): `fitWithin`, `compressImage` (canvas → WebP, trả file gốc khi SVG/GIF, lỗi hoặc không nhỏ hơn), `IMAGE_PRESETS` (`cover` 1600, `card` 1200, `logo` 600).
- `src/lib/image-compress.test.ts` (mới): 5 test cho `fitWithin` và nhánh SVG.
- Áp dụng sau khi kiểm loại/dung lượng trên file gốc, dùng file đã nén cho đường dẫn, `contentType` và xem trước: `src/lib/activity-photos.ts` (`uploadPhoto`, `replacePhoto`), `admin.news_.$id.tsx`, `admin.activities.tsx`, `admin.partners.tsx`, `admin.teachers.tsx`, `admin.benefits.tsx`, `ProgramDrawer.tsx`, `ClassDrawer.tsx`.

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (29 warning cũ), `test` 597/597 pass. QA không chạy lại.
- QA Playwright Chromium (gọi trực tiếp `compressImage` trong trang): JPEG 4000x3000 giảm còn 1600x1200 WebP; PNG logo 1200x1200 nền trong suốt còn 600x600 WebP, góc vẫn alpha 0, giữa alpha 255; SVG trả đúng file gốc; ảnh nhỏ không bị phình.
- QA không upload thật lên Storage dev. Các bucket này không có `allowed_mime_types` trong migration nên WebP không bị chặn.
- Ảnh cũ đã nằm trong bucket prod vẫn nặng: cần upload lại các ảnh lớn nhất.
