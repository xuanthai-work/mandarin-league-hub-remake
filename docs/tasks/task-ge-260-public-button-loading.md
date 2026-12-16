# TASK-GE-260-PUBLIC-BUTTON-LOADING

Ngày: 2026-12-16. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Các nút `<button>` ở form công khai, đăng nhập và cổng thành viên chưa có spinner như `Button` (TASK-GE-259). Giữ nguyên kiểu dáng.

## Thay đổi

- `ui/button.tsx`: tách và export `ButtonSpinner`, `Button` dùng lại.
- `ApplicationForm`, `ApplicationLookup`, `EnrollmentDialog`, `ActivityRegisterBox`, `NewPasswordForm`, `OnboardingPlans`, `login`, `member.dashboard`: nút đang chạy hiện `ButtonSpinner` thay icon, có `aria-busy`.

## Verification

- Dev chạy: `tsc` 0 lỗi; `lint` 0 lỗi, 30 warnings cũ; `test` 732/732.
- QA: đọc diff; thử nút đăng nhập trên dev server (chặn request): spinner thay icon, nút bị khóa, có `aria-busy`.
