# TASK-GE-282 — Duyệt riêng từng nguyện vọng và kết nạp

## Bối cảnh & yêu cầu

Sau GE-281, giao diện vẫn đổi một trạng thái chung. User chốt: hai tab NV1 / NV2 trong "Xử lý & Kết nạp"; còn nguyện vọng đang xét thì chưa kết nạp; một đồng ý một từ chối thì chỉ kết nạp vào vị trí đồng ý; cả hai đồng ý thì HR chọn (bàn bạc giữa hai ban ở ngoài hệ thống).

## Thay đổi

- `supabase/migrations/0099_application_summary_waits_all_wishes.sql`: trạng thái chung chỉ `approved` khi không còn nguyện vọng đang xét; trigger đóng nguyện vọng khi tạo thành viên.
- `WishDecision.tsx` (mới): duyệt từng nguyện vọng, có tab khi từ 2 nguyện vọng.
- `CandidateDossierDrawer.tsx`: bỏ ô trạng thái chung; thêm Rút đơn / Khôi phục; kết nạp theo nguyện vọng đã chấp thuận; lịch sử hiện nguyện vọng.
- `accounts.functions.ts`: `approveApplication` nhận `rank`, server tự đọc ban và chức vụ.
- `recruitment.ts`: `admissionWish()`; `shared.ts`: nhãn "Đã đóng"; `AGENTS.md`.
- Test: `WishDecision.test.tsx`, `recruitment.test.ts`.

## Nghiệm thu

- Dev báo: tsc 0, lint 0 lỗi (31 warning, 1 mới: `react-refresh/only-export-components` ở `WishDecision.tsx`), test 763/763.
- QA trên dev server bằng tài khoản Co-founder test, hồ sơ `[QA test]` (đã xóa sau khi test): 1 đồng ý 1 đang xét thì không có phần kết nạp; 1 đồng ý 1 từ chối thì kết nạp đúng NV1, NV2 đóng; 2 đồng ý thì phải chọn, kết nạp NV2 đóng NV1; 2 từ chối thì hồ sơ bị từ chối; server chặn kết nạp khi còn nguyện vọng đang xét (không tạo thành viên); Rút đơn / Khôi phục đúng; 1 nguyện vọng không có tab; màn 360px không tràn; lịch sử ghi NV; không lỗi console.
- Chưa kiểm: tài khoản Trưởng / Phó Ban HR (chỉ kiểm Co-founder).

## Còn lại

- Chạy 0098 rồi 0099 trên **prod** trước khi deploy.
- GE-283: số đếm / chấm đỏ đang theo trạng thái chung `submitted`, nên hồ sơ còn một nguyện vọng chờ có thể không được đếm; bộ lọc, CSV.
- GE-284: trang tra cứu.
