# TASK-GE-290: Một khung xét duyệt, một nút lưu

## Bối cảnh & yêu cầu

Tab "Xử lý & Kết nạp" có hai khung, hai nút lưu và hai ô ghi chú nội bộ. User yêu cầu gộp làm một, giữ lý do nội bộ và lời nhắn công khai, bỏ ghi chú chung.

## Thay đổi

- `WishDecision.tsx` (+ test): một khung, nút "Lưu thay đổi" lưu mọi nguyện vọng đã đổi và lời nhắn, có dòng "Sẽ lưu"; hồ sơ bị khóa chỉ lưu lời nhắn.
- `CandidateDossierDrawer.tsx`: bỏ khung "Lời nhắn & ghi chú". Cột `admin_note` vẫn còn trong DB nhưng không còn hiển thị.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (31 warning cũ); test 87 file, 778 pass.
- QA lần 1: FAIL (nháp lý do bị khóa làm không lưu được lời nhắn). Lần 2: PASS.
- QA trên trình duyệt (lần 1): lưu hai nguyện vọng một lần, lịch sử đúng lý do; hồ sơ đã rút vẫn sửa lời nhắn và khôi phục được; 360px không tràn; không lỗi console.
