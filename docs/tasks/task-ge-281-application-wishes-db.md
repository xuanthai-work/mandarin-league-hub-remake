# TASK-GE-281 — Trạng thái riêng cho từng nguyện vọng (tầng database)

## Bối cảnh & yêu cầu

Ứng viên đăng ký tối đa 2 nguyện vọng, có thể khác ban, nhưng hồ sơ chỉ có một trạng thái nên một ban từ chối là rớt cả hai. User chốt: mỗi nguyện vọng một trạng thái (bảng riêng), HR / Co-founder vẫn là người bấm duyệt, không đổi ma trận quyền; hai nguyện vọng xét song song, cả hai cùng nhận thì HR chọn khi kết nạp.

Lộ trình: GE-281 database, GE-282 ngăn hồ sơ và kết nạp, GE-283 danh sách / số đếm / CSV, GE-284 trang tra cứu.

## Thay đổi

- `supabase/migrations/0098_application_wishes.sql`: bảng `application_wishes` (client chỉ đọc, cần `candidates.edit`); cột `wish_rank`, `wish_department` trong lịch sử; trigger tạo nguyện vọng khi nộp đơn; RPC `set_wish_status`; `set_application_status` đồng bộ nguyện vọng; chuyển dữ liệu cũ.
- `src/integrations/supabase/types.ts`: kiểu cho bảng, 2 cột, RPC.
- `AGENTS.md`: thêm quyết định kiến trúc.

## Nghiệm thu

- Dev báo: tsc 0 lỗi, lint 0 lỗi (30 warning cũ), test 755/755.
- Review diff: đúng phạm vi, đúng đặc tả.
- User chạy 0098 trên Supabase dev hai lần, không lỗi.
- Script kiểm thử SQL (tự rollback) trên dev, 13/13 đúng: hồ sơ cũ đủ nguyện vọng; hồ sơ mới tự tạo nguyện vọng; từ chối một không làm rớt hồ sơ, từ chối cả hai thì rớt; một dòng lịch sử mỗi lần đổi; kết nạp đóng nguyện vọng còn lại và chặn đổi sau đó; người không có quyền không đọc, không gọi, không ghi được.
- Chưa kiểm trên trình duyệt (giao diện không đổi).

## Còn lại

- Chạy 0098 trên **prod** (bắt buộc trước khi deploy GE-282).
- GE-282: nhãn và chấm màu cho `closed`; lịch sử hiện nguyện vọng; `approveApplication` đang bỏ qua lỗi RPC.
