# TASK-GE-291: Tab nguyện vọng rõ hơn, bỏ thông tin lặp

## Bối cảnh & yêu cầu

Hàng tab nguyện vọng và dòng thông tin ngay dưới lặp tên ban; tab đang chọn khó nhận ra.

## Thay đổi

- `WishDecision.tsx` (+ test): hồ sơ 2 nguyện vọng bỏ dòng thông tin, chức vụ lên tab; tab đang chọn có viền xanh. Hồ sơ 1 nguyện vọng giữ dòng thông tin.

## Verification

- Dev: tsc 0 lỗi; lint 0 lỗi (31 warning cũ); test 87 file, 778 pass.
- QA lần 1: FAIL (360px chấm trạng thái đứng riêng một dòng). Lần 2: PASS.
- QA trên trình duyệt: viền theo đúng tab, hồ sơ 1 nguyện vọng vẫn thấy chức vụ, 360px không tràn, không lỗi console.
