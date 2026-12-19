# TASK-GE-287: Cột trạng thái theo từng nguyện vọng ở bảng ứng viên

## Bối cảnh & yêu cầu

Trạng thái bị lặp (dòng nhỏ dưới nguyện vọng và pill ở cột "Trạng thái"). User yêu cầu bỏ cột "Năng lực", cột "Trạng thái" hiện một dòng cho mỗi nguyện vọng theo kiểu chấm màu + chữ.

## Thay đổi

- `src/components/admin/candidates/CandidateTableView.tsx`: bỏ cột `skills`; gộp ô nguyện vọng và ô trạng thái thành một ô `colSpan={2}` để mỗi trạng thái ngang hàng với nguyện vọng; bỏ `StatusPill`. Không có dữ liệu nguyện vọng thì hiện trạng thái chung một lần.
- `src/components/admin/candidates/CandidateTableView.test.tsx`: cập nhật assertion, thêm test trạng thái từng nguyện vọng.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (31 warning cũ); test 86 file, 773 pass.
- QA (Playwright, 1280px và 1440px): không còn cột "Năng lực"; NV1/NV2 ngang hàng với trạng thái; chữ trạng thái lệch tiêu đề 4px (không đáng kể); không lỗi console. Dữ liệu `[QA test]` đã xóa.
- Chưa kiểm trên trình duyệt: tài khoản chỉ có `candidates.view`.
- Ghi nhận ngoài phạm vi: ở 1280px bảng vẫn cuộn ngang 78px do `min-w-[1000px]` có từ trước.
