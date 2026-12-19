# TASK-GE-285-DOSSIER-TABS-TOP-AND-DEPT-WRAP

Ngày: 2026-12-19 · Dev: Gemini · Kết quả: **PASS**

## Bối cảnh & Yêu cầu

Sau GE-284: tab được focus có khung xanh; hàng liên hệ nằm trên thanh tab; ở 1280px tên ban bị cắt còn "Ban Tr…".

## Thay đổi

- `src/components/admin/candidates/CandidateDossierDrawer.tsx`: bỏ khung focus (thay bằng nền nhạt), thanh tab sát header, hàng liên hệ chuyển vào tab "Hồ sơ & Trả lời".
- `src/components/admin/candidates/CandidateTableView.tsx`: tên ban xuống dòng thay vì cắt, chức vụ đi liền một khối.

## Verification Gates

- Dev: `tsc` 0 lỗi; `lint` 0 lỗi, 31 warning cũ; `test` 86 file, 771 test pass.
- QA Playwright ở 1280 và 360px: thanh tab cách mép 0px (cả khi cuộn), liên hệ nằm dưới tab và chỉ ở tab hồ sơ, chuyển tab bằng phím không còn khung, không chữ nào bị cắt, không lỗi console. Hồ sơ `[QA test]` đã xóa.
- Chưa kiểm trên trình duyệt: tài khoản chỉ có `candidates.view`.
