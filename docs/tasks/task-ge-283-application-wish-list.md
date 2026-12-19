# TASK-GE-283-APPLICATION-WISH-LIST

Ngày: 2026-12-19 · Dev: Gemini · Kết quả: **PASS**

## Bối cảnh & Yêu cầu

Sau GE-281 / GE-282 mỗi nguyện vọng có trạng thái riêng, nhưng danh sách ứng viên, bộ lọc, thẻ số liệu, chấm đỏ, Tổng quan và CSV vẫn đọc trạng thái chung. Hồ sơ còn một nguyện vọng chờ (trạng thái chung `reviewing`) không còn được đếm. Không migration, không đổi quyền.

## Thay đổi

- `src/components/admin/candidates/shared.ts`: kiểu `WishSummary`, `CandidateListItem`; hàm `wishStatus`, `hasAnyStatus`, `matchesStatusAndDept`.
- `src/components/admin/candidates/shared.test.ts` (mới): test ba hàm trên.
- `src/routes/_authenticated/admin.candidates.tsx`: tải kèm `application_wishes`; lọc Ban + trạng thái trên cùng một nguyện vọng; CSV thêm "Trạng thái NV1" / "Trạng thái NV2".
- `src/components/admin/candidates/CandidateTableView.tsx`: chấm màu và nhãn trạng thái từng nguyện vọng.
- `src/components/admin/candidates/CandidateMetricsStrip.tsx`: "Cần xem xét", "Vòng phỏng vấn" đếm theo nguyện vọng.
- `src/components/admin/useAdminNavBadges.ts`, `src/routes/_authenticated/admin.index.tsx`: đếm hồ sơ có nguyện vọng `submitted` qua `application_wishes!inner`.

## Verification Gates

- Dev: `tsc` 0 lỗi; `lint` 0 lỗi, 31 warning cũ; `test` 86 file, 771 test pass.
- QA Playwright trên DB dev, tài khoản quản trị, với 2 hồ sơ `[QA test]` (đã xóa):
  - Hồ sơ NV1 chấp thuận + NV2 đã gửi và hồ sơ hai nguyện vọng đã gửi: chấm đỏ, Tổng quan, "Cần xem xét" đều đếm 2.
  - Lọc Truyền thông + "Đã gửi" không ra hồ sơ hỗn hợp; lọc Chuyên môn + "Được chấp thuận" cũng không.
  - CSV có đúng trạng thái NV1 / NV2; không lỗi console.
- Chưa kiểm trên trình duyệt: tài khoản chỉ có `candidates.view` (nhánh `candidate_profiles` không đổi trong diff).

## Ghi chú

- Cột "Nguyện vọng" hẹp nên nhãn trạng thái làm tên ban bị cắt, chức vụ không còn hiện (vẫn có trong tooltip).
