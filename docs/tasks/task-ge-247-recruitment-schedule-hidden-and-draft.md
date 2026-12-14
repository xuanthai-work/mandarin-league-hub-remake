# TASK-GE-247 — Đợt tuyển hẹn ngày phải ẩn, gỡ view hở quyền ghi

- Dev: Gemini (agy)
- Ngày hoàn thành: 2026-12-14
- Kết quả: **PASS**

## Bối cảnh & yêu cầu

Sửa commit `bf473da` (công bố đợt tuyển trước ngày mở, đẩy thẳng lên `dev`, chưa qua quy trình task):

- View `recruitment_public_periods` trong `0092` cho khách chưa đăng nhập quyền ghi và không đi qua RLS.
- "Công khai vào ngày bắt đầu" báo là ẩn nhưng trang công khai hiện ngay.
- Dòng `scheduled` cũ (trước đây là "Nháp") có thể tự thành công khai.

User quyết định: giữ hai lựa chọn khi tạo đợt ("Công khai ngay", "Công khai vào ngày bắt đầu"), không đưa lại lựa chọn nháp vì rườm rà quy trình.

## Thay đổi

- `supabase/migrations/0092_recruitment_scheduled_public.sql` (sửa tại chỗ, chưa chạy prod): bỏ view; `recruitment_period_is_public(status, starts_on, ends_on)` ẩn đợt `scheduled` tới ngày bắt đầu; tự tạo `maintenance_runs` nếu thiếu; chuyển dòng `scheduled` cũ sang `draft` đúng một lần.
- `src/lib/recruitment.ts`: `isPubliclyVisiblePeriod` khớp predicate SQL; `periodAdminLabel` thêm "Hẹn công khai".
- `src/routes/_authenticated/admin.recruitment.tsx`: nút "Công bố" luôn ghi `open`; bảng "Sắp mở" phân biệt "Hẹn công khai"; cập nhật hint trạng thái.
- `src/lib/recruitment.test.ts`: test theo hành vi mới.
- `AGENTS.md`: thêm quyết định kiến trúc về công bố đợt tuyển.

## Verification

- `tsc --noEmit`: 0 lỗi · `lint`: 0 lỗi, 29 warning cũ · `test`: 628/628 (Dev chạy).
- Playwright trên dev (đã chạy `0092` bản mới), dữ liệu `[QA test]` đã xóa:
  - Đợt hẹn ngày: khách không đọc được từ database; admin đang đăng nhập cũng không thấy ở `/join` và trang chủ.
  - Đổi sang "Công khai ngay": hiện "Sắp mở, còn 22 ngày", chưa có form.
  - Trùng ngày: chặn ở giao diện và bằng trigger khi ghi thẳng qua REST.
  - "Tạm đóng" rồi "Công bố" lại hoạt động.
- Chưa kiểm: đợt tự mở đúng 0 giờ ngày bắt đầu (chỉ có unit test).

## Triển khai prod

Chạy `0092` trên Supabase prod **trước** khi merge `dev` → `main`.
