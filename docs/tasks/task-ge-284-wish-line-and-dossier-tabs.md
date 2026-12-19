# TASK-GE-284-WISH-LINE-AND-DOSSIER-TABS

Ngày: 2026-12-19 · Dev: Gemini · Kết quả: **PASS**

## Bối cảnh & Yêu cầu

Sau GE-283, nhãn trạng thái làm mất chức vụ ở cột "Nguyện vọng". Thanh tab trong drawer hồ sơ ứng viên khó nhìn: nội dung lọt qua khe phía trên, tab đang chọn mờ. User chọn kiểu tab gạch chân.

## Thay đổi

- `src/components/admin/candidates/CandidateTableView.tsx`: trạng thái nguyện vọng xuống dòng dưới, chức vụ không bị cắt.
- `src/components/admin/candidates/CandidateDossierDrawer.tsx`: tab gạch chân, `sticky -top-5` bù `py-5` của thân drawer.

## Verification Gates

- Dev: `tsc` 0 lỗi; `lint` 0 lỗi, 31 warning cũ; `test` 86 file, 771 test pass.
- QA Playwright ở 1440, 1280, 360px: chức vụ không bị cắt; cuộn drawer thanh tab cách mép 0px; gạch chân trượt đúng tab; 360px xếp 2×2 không tràn; không lỗi console. Hồ sơ `[QA test]` đã xóa.

## Ghi chú

- Ở 1280px cột "Nguyện vọng" hẹp, tên ban bị cắt còn "Ban Tr…" (đúng spec, nhưng khó đọc).
