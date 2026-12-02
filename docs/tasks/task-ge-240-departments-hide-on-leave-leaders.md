# TASK-GE-240-DEPARTMENTS-HIDE-ON-LEAVE-LEADERS

- **Dev**: Gemini
- **Ngày**: 2026-12-02
- **Kết quả QA**: PASS (lần 1)

## Bối cảnh & yêu cầu

Trang admin `/admin/departments` vẫn hiện Trưởng Ban / Phó Ban đang Tạm nghỉ (`on_leave`) trên thẻ Ban và drawer (ví dụ Phó Ban Đào Mỹ Uyên của Ban Truyền thông – Marketing), gây hiểu nhầm là chưa cập nhật. User chọn loại người tạm nghỉ khỏi danh sách lãnh đạo. Trang công khai (`public_org_chart()`) đã chỉ lấy người `active` nên không đổi.

## Thay đổi theo file

- `src/lib/department-summary.ts`: `summarizeDepartments` chọn `head` và `deputies` từ những người không `on_leave` (và không `left`); `activeCount`, `onLeaveCount`, `warnings` giữ nguyên. Ban chỉ còn Trưởng Ban đang nghỉ thì có cảnh báo `no_head`.
- `src/lib/department-summary.test.ts`: thêm 3 test (Phó Ban nghỉ bị loại nhưng vẫn tính `onLeaveCount`; Trưởng Ban nghỉ → `head = null` + `no_head`; Trưởng Ban đang hoạt động được chọn thay người nghỉ dù mã nhỏ hơn).

## Verification

- Dev: `tsc` 0 lỗi, `lint` 0 lỗi (29 warning cũ), `test` 592/592 pass. QA không chạy lại.
- QA đọc diff: khớp đặc tả, `DepartmentCard`/`DepartmentDrawer` chỉ đọc `summary.head`/`summary.deputies` nên không cần sửa. Không kiểm UI bằng Playwright vì chỉ đổi logic thuần đã có test.
