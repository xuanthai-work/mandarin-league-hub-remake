# TASK-GE-288: Bảng ứng viên vừa khung ở 1280px

## Bối cảnh & yêu cầu

Ở 1280px bảng cuộn ngang 78px do `min-w-[1000px]`, nút mũi tên cuối hàng bị khuất.

## Thay đổi

- `src/components/admin/candidates/CandidateTableView.tsx`: `min-w-[1000px]` thành `min-w-[900px]`.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (31 warning cũ); test 86 file, 773 pass.
- QA (Playwright): 1280px và 1440px không cuộn ngang, nút mũi tên thấy đủ, trạng thái ngang hàng nguyện vọng, không lỗi console. Dữ liệu `[QA test]` đã xóa.
