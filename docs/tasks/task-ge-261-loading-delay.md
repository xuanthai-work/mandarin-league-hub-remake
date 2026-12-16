# TASK-GE-261-LOADING-DELAY

Ngày: 2026-12-16. Kết quả: **PASS**.

## Bối cảnh & yêu cầu

Thanh tải trên cùng và khung xương hiện ngay, nên trang tải nhanh bị nháy. Yêu cầu: chỉ hiện khi tải quá 250ms, giữ nguyên giao diện.

## Thay đổi

- `GlobalLoadingScreen.tsx`: thanh tải bật bằng timer 250ms; overlay giữ mốc 500ms.
- `styles.css`: class `.tml-skeleton` (ẩn 250ms rồi nhịp mờ; giảm chuyển động thì đứng yên nhưng vẫn trễ).
- `ui/skeleton.tsx`, `ContributionsMetrics`, `LeaderboardPanel`, `TransactionLedger`, `admin.activities`, `admin.news`, `teachers.index`: `animate-pulse` đổi sang `tml-skeleton`.
- Test mới: `GlobalLoadingScreen.test.tsx`, `skeleton.test.tsx`.

## Verification

- Dev chạy: `tsc` 0 lỗi; `lint` 0 lỗi, 30 warnings cũ; `test` 736/736.
- QA: đọc diff; trên dev server đo `.tml-skeleton`: ẩn đến 249ms, hiện từ 251ms; nhịp mờ 0.5; giảm chuyển động thì đứng yên. Thanh tải kiểm bằng unit test.
